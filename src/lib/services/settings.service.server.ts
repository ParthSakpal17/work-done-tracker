import { createHash, randomBytes } from "node:crypto";

import type {
  ApiKeyIssued,
  ApiKeyRecord,
  AuditEntryRecord,
  ConnectedAccountRecord,
  DataExportResult,
  Paginated,
  PreferencesRecord,
  SecurityState,
  SessionRecord,
  SettingsOverview,
} from "@/lib/dto";
import { analysisRepository } from "@/lib/repositories/analysis.repository.server";
import type { Db } from "@/lib/repositories/base.server";
import { billingRepository } from "@/lib/repositories/billing.repository.server";
import { jobRepository } from "@/lib/repositories/job.repository.server";
import { profileRepository } from "@/lib/repositories/profile.repository.server";
import { resumeRepository } from "@/lib/repositories/resume.repository.server";
import { settingsRepository } from "@/lib/repositories/settings.repository.server";
import type {
  AuditLogQuery,
  ConnectAccountInput,
  CreateApiKeyInput,
  PreferencesPatch,
  RegisterSessionInput,
} from "@/lib/schemas";

const API_KEY_PREFIX = "rr";

/** Camel-case patch → database column patch. Keeps SQL naming out of the UI. */
const PREFERENCE_COLUMN_MAP: Record<keyof PreferencesPatch, string> = {
  theme: "theme",
  language: "language",
  timezone: "timezone",
  reduceMotion: "reduce_motion",
  highContrast: "high_contrast",
  largerText: "larger_text",
  notifyProductEmails: "notify_product_emails",
  notifyAnalysisComplete: "notify_analysis_complete",
  notifyWeeklySummary: "notify_weekly_summary",
  notifyBillingAlerts: "notify_billing_alerts",
  notifySecurityAlerts: "notify_security_alerts",
  privacyProfileDiscoverable: "privacy_profile_discoverable",
  privacyUsageAnalytics: "privacy_usage_analytics",
  privacyAiTraining: "privacy_ai_training",
  privacyRetentionDays: "privacy_retention_days",
};

function toColumns(patch: PreferencesPatch): Record<string, unknown> {
  const columns: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    const column = PREFERENCE_COLUMN_MAP[key as keyof PreferencesPatch];
    if (column) columns[column] = value;
  }
  return columns;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function issueToken(): { token: string; prefix: string } {
  const secret = randomBytes(24).toString("base64url");
  const prefix = `${API_KEY_PREFIX}_${randomBytes(4).toString("hex")}`;
  return { token: `${prefix}_${secret}`, prefix };
}

function expiryFromDays(days: number | null): string | null {
  if (!days) return null;
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

type AuditContext = { ipAddress?: string; userAgent?: string };

async function record(
  db: Db,
  userId: string,
  action: string,
  category: string,
  description: string,
  context: AuditContext = {},
) {
  // Audit writes must never break the action they describe.
  try {
    await settingsRepository.appendAudit(db, userId, {
      action,
      category,
      description,
      ...(context.ipAddress ? { ipAddress: context.ipAddress } : {}),
      ...(context.userAgent ? { userAgent: context.userAgent } : {}),
    });
  } catch {
    /* ignore */
  }
}

export const settingsService = {
  async overview(db: Db, userId: string, identity: {
    email: string;
    emailConfirmed: boolean;
    providers: string[];
    lastSignInAt: string | null;
  }): Promise<SettingsOverview> {
    const [profile, preferences, apiKeys, sessions, connectedAccounts, audit] = await Promise.all([
      profileRepository.find(db, userId),
      settingsRepository.findPreferences(db, userId),
      settingsRepository.listApiKeys(db, userId),
      settingsRepository.listSessions(db, userId),
      settingsRepository.listConnectedAccounts(db, userId),
      settingsRepository.listAudit(db, userId, { page: 1, pageSize: 10 }),
    ]);

    const security: SecurityState = {
      email: identity.email,
      emailConfirmed: identity.emailConfirmed,
      hasPassword: identity.providers.includes("email"),
      providers: identity.providers,
      lastSignInAt: identity.lastSignInAt,
      activeSessions: sessions.length,
      activeApiKeys: apiKeys.filter((key) => !key.revokedAt).length,
    };

    return {
      profile,
      preferences,
      security,
      apiKeys,
      sessions,
      connectedAccounts,
      audit: audit.items,
    };
  },

  getPreferences(db: Db, userId: string): Promise<PreferencesRecord> {
    return settingsRepository.findPreferences(db, userId);
  },

  async updatePreferences(
    db: Db,
    userId: string,
    patch: PreferencesPatch,
    context: AuditContext = {},
  ): Promise<PreferencesRecord> {
    const columns = toColumns(patch);
    if (Object.keys(columns).length === 0) {
      return settingsRepository.findPreferences(db, userId);
    }
    const next = await settingsRepository.upsertPreferences(db, userId, columns);
    await record(
      db,
      userId,
      "preferences.updated",
      "settings",
      `Updated ${Object.keys(patch).join(", ")}`,
      context,
    );
    return next;
  },

  listApiKeys(db: Db, userId: string): Promise<ApiKeyRecord[]> {
    return settingsRepository.listApiKeys(db, userId);
  },

  async createApiKey(
    db: Db,
    userId: string,
    input: CreateApiKeyInput,
    context: AuditContext = {},
  ): Promise<ApiKeyIssued> {
    const active = await settingsRepository.countActiveApiKeys(db, userId);
    if (active >= 10) throw new Error("You can have at most 10 active API keys");

    const { token, prefix } = issueToken();
    const key = await settingsRepository.createApiKey(db, userId, {
      name: input.name,
      prefix,
      tokenHash: hashToken(token),
      scopes: input.scopes,
      expiresAt: expiryFromDays(input.expiresInDays),
    });
    await record(db, userId, "api_key.created", "security", `Created key "${input.name}"`, context);
    return { key, token };
  },

  async revokeApiKey(db: Db, userId: string, id: string, context: AuditContext = {}) {
    await settingsRepository.revokeApiKey(db, userId, id);
    await record(db, userId, "api_key.revoked", "security", "Revoked an API key", context);
  },

  async deleteApiKey(db: Db, userId: string, id: string, context: AuditContext = {}) {
    await settingsRepository.deleteApiKey(db, userId, id);
    await record(db, userId, "api_key.deleted", "security", "Deleted an API key", context);
  },

  listSessions(db: Db, userId: string): Promise<SessionRecord[]> {
    return settingsRepository.listSessions(db, userId);
  },

  async registerSession(
    db: Db,
    userId: string,
    input: RegisterSessionInput,
    context: AuditContext = {},
  ): Promise<SessionRecord[]> {
    await settingsRepository.upsertSession(db, userId, {
      sessionToken: hashToken(input.sessionToken).slice(0, 40),
      device: input.device,
      browser: input.browser,
      platform: input.platform,
      ipAddress: context.ipAddress ?? "",
    });
    return settingsRepository.listSessions(db, userId);
  },

  async revokeSession(db: Db, userId: string, id: string, context: AuditContext = {}) {
    await settingsRepository.revokeSession(db, userId, id);
    await record(db, userId, "session.revoked", "security", "Signed out a device", context);
  },

  async revokeOtherSessions(db: Db, userId: string, context: AuditContext = {}) {
    await settingsRepository.revokeOtherSessions(db, userId);
    await record(
      db,
      userId,
      "session.revoked_all",
      "security",
      "Signed out all other devices",
      context,
    );
  },

  listConnectedAccounts(db: Db, userId: string): Promise<ConnectedAccountRecord[]> {
    return settingsRepository.listConnectedAccounts(db, userId);
  },

  async connectAccount(
    db: Db,
    userId: string,
    input: ConnectAccountInput,
    context: AuditContext = {},
  ): Promise<ConnectedAccountRecord> {
    const account = await settingsRepository.upsertConnectedAccount(db, userId, input);
    await record(
      db,
      userId,
      "connection.added",
      "account",
      `Connected ${input.provider}`,
      context,
    );
    return account;
  },

  async disconnectAccount(db: Db, userId: string, provider: string, context: AuditContext = {}) {
    await settingsRepository.deleteConnectedAccount(db, userId, provider);
    await record(db, userId, "connection.removed", "account", `Disconnected ${provider}`, context);
  },

  async listAudit(
    db: Db,
    userId: string,
    query: AuditLogQuery,
  ): Promise<Paginated<AuditEntryRecord>> {
    const { items, total } = await settingsRepository.listAudit(db, userId, {
      ...(query.category ? { category: query.category } : {}),
      page: query.page,
      pageSize: query.pageSize,
    });
    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      pageCount: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  },

  /** Portable JSON archive of everything the account owns. */
  async exportData(db: Db, userId: string, context: AuditContext = {}): Promise<DataExportResult> {
    const [profile, preferences, resumes, jobs, analyses, subscription, invoices, payments, audit] =
      await Promise.all([
        profileRepository.find(db, userId),
        settingsRepository.findPreferences(db, userId),
        resumeRepository.listByUser(db, userId, {
          search: "",
          favoritesOnly: false,
          fileType: "all",
          sort: "newest",
          page: 1,
          pageSize: 200,
        }),
        jobRepository.listByUser(db, userId, {
          search: "",
          status: "all",
          favoritesOnly: false,
          employmentType: "all",
          experienceLevel: "all",
          source: "all",
          sort: "newest",
          page: 1,
          pageSize: 200,
        }),
        analysisRepository.listByUser(db, userId, 500),
        billingRepository.findSubscription(db, userId),
        billingRepository.listInvoices(db, userId),
        billingRepository.listPayments(db, userId),
        settingsRepository.listAudit(db, userId, { page: 1, pageSize: 200 }),
      ]);

    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      preferences,
      resumes: resumes.items,
      jobDescriptions: jobs.items,
      analyses,
      billing: { subscription, invoices, payments },
      auditLog: audit.items,
    };

    await record(db, userId, "data.exported", "privacy", "Exported account data", context);
    return {
      fileName: `resumerank-export-${new Date().toISOString().slice(0, 10)}.json`,
      json: JSON.stringify(payload, null, 2),
    };
  },
};
