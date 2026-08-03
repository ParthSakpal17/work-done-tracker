import type {
  ApiKeyRecord,
  AuditEntryRecord,
  ConnectedAccountRecord,
  PreferencesRecord,
  SessionRecord,
} from "@/lib/dto";
import {
  num,
  nullableStr,
  str,
  strArray,
  unwrap,
  type Db,
  type Row,
} from "@/lib/repositories/base.server";

function bool(row: Row, key: string, fallback = false): boolean {
  const value = row[key];
  return typeof value === "boolean" ? value : fallback;
}

const PREFERENCE_COLUMNS =
  "theme, language, timezone, reduce_motion, high_contrast, larger_text, notify_product_emails, notify_analysis_complete, notify_weekly_summary, notify_billing_alerts, notify_security_alerts, privacy_profile_discoverable, privacy_usage_analytics, privacy_ai_training, privacy_retention_days, updated_at";

export const DEFAULT_PREFERENCES: PreferencesRecord = {
  theme: "system",
  language: "en",
  timezone: "UTC",
  reduceMotion: false,
  highContrast: false,
  largerText: false,
  notifyProductEmails: true,
  notifyAnalysisComplete: true,
  notifyWeeklySummary: false,
  notifyBillingAlerts: true,
  notifySecurityAlerts: true,
  privacyProfileDiscoverable: false,
  privacyUsageAnalytics: true,
  privacyAiTraining: false,
  privacyRetentionDays: 365,
  updatedAt: null,
};

function mapPreferences(row: Row): PreferencesRecord {
  return {
    theme: str(row, "theme", DEFAULT_PREFERENCES.theme),
    language: str(row, "language", DEFAULT_PREFERENCES.language),
    timezone: str(row, "timezone", DEFAULT_PREFERENCES.timezone),
    reduceMotion: bool(row, "reduce_motion"),
    highContrast: bool(row, "high_contrast"),
    largerText: bool(row, "larger_text"),
    notifyProductEmails: bool(row, "notify_product_emails", true),
    notifyAnalysisComplete: bool(row, "notify_analysis_complete", true),
    notifyWeeklySummary: bool(row, "notify_weekly_summary"),
    notifyBillingAlerts: bool(row, "notify_billing_alerts", true),
    notifySecurityAlerts: bool(row, "notify_security_alerts", true),
    privacyProfileDiscoverable: bool(row, "privacy_profile_discoverable"),
    privacyUsageAnalytics: bool(row, "privacy_usage_analytics", true),
    privacyAiTraining: bool(row, "privacy_ai_training"),
    privacyRetentionDays: num(row, "privacy_retention_days", 365),
    updatedAt: nullableStr(row, "updated_at"),
  };
}

function mapApiKey(row: Row): ApiKeyRecord {
  return {
    id: str(row, "id"),
    name: str(row, "name"),
    prefix: str(row, "prefix"),
    scopes: strArray(row["scopes"]),
    lastUsedAt: nullableStr(row, "last_used_at"),
    expiresAt: nullableStr(row, "expires_at"),
    revokedAt: nullableStr(row, "revoked_at"),
    createdAt: str(row, "created_at"),
  };
}

function mapSession(row: Row): SessionRecord {
  return {
    id: str(row, "id"),
    device: str(row, "device"),
    browser: str(row, "browser"),
    platform: str(row, "platform"),
    ipAddress: str(row, "ip_address"),
    location: str(row, "location"),
    isCurrent: bool(row, "is_current"),
    lastSeenAt: str(row, "last_seen_at"),
    revokedAt: nullableStr(row, "revoked_at"),
    createdAt: str(row, "created_at"),
  };
}

function mapConnectedAccount(row: Row): ConnectedAccountRecord {
  return {
    id: str(row, "id"),
    provider: str(row, "provider"),
    accountEmail: str(row, "account_email"),
    accountLabel: str(row, "account_label"),
    status: str(row, "status", "connected"),
    connectedAt: str(row, "connected_at"),
  };
}

function mapAuditEntry(row: Row): AuditEntryRecord {
  return {
    id: str(row, "id"),
    action: str(row, "action"),
    category: str(row, "category", "account"),
    description: str(row, "description"),
    ipAddress: str(row, "ip_address"),
    userAgent: str(row, "user_agent"),
    createdAt: str(row, "created_at"),
  };
}

/** Only place that knows how settings rows are shaped in the database. */
export const settingsRepository = {
  async findPreferences(db: Db, userId: string): Promise<PreferencesRecord> {
    const { data, error } = await db
      .from("user_preferences")
      .select(PREFERENCE_COLUMNS)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapPreferences(data as unknown as Row) : DEFAULT_PREFERENCES;
  },

  async upsertPreferences(
    db: Db,
    userId: string,
    patch: Record<string, unknown>,
  ): Promise<PreferencesRecord> {
    const data = unwrap(
      await db
        .from("user_preferences")
        .upsert({ user_id: userId, ...patch }, { onConflict: "user_id" })
        .select(PREFERENCE_COLUMNS)
        .single(),
      "Preferences could not be saved",
    );
    return mapPreferences(data as unknown as Row);
  },

  async listApiKeys(db: Db, userId: string): Promise<ApiKeyRecord[]> {
    const { data, error } = await db
      .from("api_keys")
      .select("id, name, prefix, scopes, last_used_at, expires_at, revoked_at, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as unknown as Row[]).map(mapApiKey);
  },

  async createApiKey(
    db: Db,
    userId: string,
    input: {
      name: string;
      prefix: string;
      tokenHash: string;
      scopes: string[];
      expiresAt: string | null;
    },
  ): Promise<ApiKeyRecord> {
    const data = unwrap(
      await db
        .from("api_keys")
        .insert({
          user_id: userId,
          name: input.name,
          prefix: input.prefix,
          token_hash: input.tokenHash,
          scopes: input.scopes,
          expires_at: input.expiresAt,
        })
        .select("id, name, prefix, scopes, last_used_at, expires_at, revoked_at, created_at")
        .single(),
      "API key could not be created",
    );
    return mapApiKey(data as unknown as Row);
  },

  async revokeApiKey(db: Db, userId: string, id: string): Promise<void> {
    const { error } = await db
      .from("api_keys")
      .update({ revoked_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("id", id);
    if (error) throw new Error(error.message);
  },

  async deleteApiKey(db: Db, userId: string, id: string): Promise<void> {
    const { error } = await db.from("api_keys").delete().eq("user_id", userId).eq("id", id);
    if (error) throw new Error(error.message);
  },

  async countActiveApiKeys(db: Db, userId: string): Promise<number> {
    const { count, error } = await db
      .from("api_keys")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("revoked_at", null);
    if (error) throw new Error(error.message);
    return count ?? 0;
  },

  async listSessions(db: Db, userId: string): Promise<SessionRecord[]> {
    const { data, error } = await db
      .from("user_sessions")
      .select(
        "id, device, browser, platform, ip_address, location, is_current, last_seen_at, revoked_at, created_at",
      )
      .eq("user_id", userId)
      .is("revoked_at", null)
      .order("last_seen_at", { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as unknown as Row[]).map(mapSession);
  },

  async upsertSession(
    db: Db,
    userId: string,
    input: {
      sessionToken: string;
      device: string;
      browser: string;
      platform: string;
      ipAddress: string;
    },
  ): Promise<void> {
    const now = new Date().toISOString();
    const { error: clearError } = await db
      .from("user_sessions")
      .update({ is_current: false })
      .eq("user_id", userId);
    if (clearError) throw new Error(clearError.message);

    const { error } = await db.from("user_sessions").upsert(
      {
        user_id: userId,
        session_token: input.sessionToken,
        device: input.device,
        browser: input.browser,
        platform: input.platform,
        ip_address: input.ipAddress,
        is_current: true,
        last_seen_at: now,
        revoked_at: null,
      },
      { onConflict: "user_id,session_token" },
    );
    if (error) throw new Error(error.message);
  },

  async revokeSession(db: Db, userId: string, id: string): Promise<void> {
    const { error } = await db
      .from("user_sessions")
      .update({ revoked_at: new Date().toISOString(), is_current: false })
      .eq("user_id", userId)
      .eq("id", id);
    if (error) throw new Error(error.message);
  },

  async revokeOtherSessions(db: Db, userId: string): Promise<void> {
    const { error } = await db
      .from("user_sessions")
      .update({ revoked_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("is_current", false)
      .is("revoked_at", null);
    if (error) throw new Error(error.message);
  },

  async countActiveSessions(db: Db, userId: string): Promise<number> {
    const { count, error } = await db
      .from("user_sessions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("revoked_at", null);
    if (error) throw new Error(error.message);
    return count ?? 0;
  },

  async listConnectedAccounts(db: Db, userId: string): Promise<ConnectedAccountRecord[]> {
    const { data, error } = await db
      .from("connected_accounts")
      .select("id, provider, account_email, account_label, status, connected_at")
      .eq("user_id", userId)
      .order("connected_at", { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as unknown as Row[]).map(mapConnectedAccount);
  },

  async upsertConnectedAccount(
    db: Db,
    userId: string,
    input: { provider: string; accountEmail: string; accountLabel: string },
  ): Promise<ConnectedAccountRecord> {
    const data = unwrap(
      await db
        .from("connected_accounts")
        .upsert(
          {
            user_id: userId,
            provider: input.provider,
            account_email: input.accountEmail,
            account_label: input.accountLabel,
            status: "connected",
            connected_at: new Date().toISOString(),
          },
          { onConflict: "user_id,provider" },
        )
        .select("id, provider, account_email, account_label, status, connected_at")
        .single(),
      "Account could not be connected",
    );
    return mapConnectedAccount(data as unknown as Row);
  },

  async deleteConnectedAccount(db: Db, userId: string, provider: string): Promise<void> {
    const { error } = await db
      .from("connected_accounts")
      .delete()
      .eq("user_id", userId)
      .eq("provider", provider);
    if (error) throw new Error(error.message);
  },

  async listAudit(
    db: Db,
    userId: string,
    options: { category?: string; page: number; pageSize: number },
  ): Promise<{ items: AuditEntryRecord[]; total: number }> {
    const from = (options.page - 1) * options.pageSize;
    let query = db
      .from("audit_log")
      .select("id, action, category, description, ip_address, user_agent, created_at", {
        count: "exact",
      })
      .eq("user_id", userId);
    if (options.category) query = query.eq("category", options.category);

    const { data, count, error } = await query
      .order("created_at", { ascending: false })
      .range(from, from + options.pageSize - 1);
    if (error) throw new Error(error.message);
    return { items: ((data ?? []) as unknown as Row[]).map(mapAuditEntry), total: count ?? 0 };
  },

  async appendAudit(
    db: Db,
    userId: string,
    entry: {
      action: string;
      category: string;
      description: string;
      metadata?: Record<string, unknown>;
      ipAddress?: string;
      userAgent?: string;
    },
  ): Promise<void> {
    const { error } = await db.from("audit_log").insert({
      user_id: userId,
      action: entry.action,
      category: entry.category,
      description: entry.description,
      metadata: entry.metadata ?? {},
      ip_address: entry.ipAddress ?? "",
      user_agent: entry.userAgent ?? "",
    });
    if (error) throw new Error(error.message);
  },
};
