import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type {
  ApiKeyIssued,
  ApiKeyRecord,
  AuditEntryRecord,
  ConnectedAccountRecord,
  DataExportResult,
  MutationResult,
  Paginated,
  PreferencesRecord,
  SessionRecord,
  SettingsOverview,
} from "@/lib/dto";
import {
  auditLogQuerySchema,
  changePasswordSchema,
  connectAccountSchema,
  createApiKeySchema,
  deleteAccountSchema,
  preferencesPatchSchema,
  registerSessionSchema,
  uuidSchema,
} from "@/lib/schemas";
import { CONNECTABLE_PROVIDER_VALUES } from "@/lib/settings/catalog";

const idSchema = z.object({ id: uuidSchema });
const providerSchema = z.object({ provider: z.enum(CONNECTABLE_PROVIDER_VALUES) });

export const getSettingsOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SettingsOverview> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    const { data } = await context.supabase.auth.getUser();
    const user = data.user;
    const identities = (user?.identities ?? []).map((identity) => identity.provider);
    const providers = Array.from(
      new Set([
        ...identities,
        ...(Array.isArray(user?.app_metadata?.providers)
          ? (user.app_metadata.providers as string[])
          : []),
      ]),
    );

    return settingsService.overview(context.supabase, context.userId, {
      email: user?.email ?? "",
      emailConfirmed: Boolean(user?.email_confirmed_at),
      providers,
      lastSignInAt: user?.last_sign_in_at ?? null,
    });
  });

export const updatePreferences = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => preferencesPatchSchema.parse(input))
  .handler(async ({ data, context }): Promise<PreferencesRecord> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    return settingsService.updatePreferences(context.supabase, context.userId, data);
  });

export const listApiKeys = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ApiKeyRecord[]> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    return settingsService.listApiKeys(context.supabase, context.userId);
  });

export const createApiKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => createApiKeySchema.parse(input))
  .handler(async ({ data, context }): Promise<ApiKeyIssued> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    return settingsService.createApiKey(context.supabase, context.userId, data);
  });

export const revokeApiKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<MutationResult> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    await settingsService.revokeApiKey(context.supabase, context.userId, data.id);
    return { ok: true };
  });

export const deleteApiKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<MutationResult> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    await settingsService.deleteApiKey(context.supabase, context.userId, data.id);
    return { ok: true };
  });

export const listSessions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SessionRecord[]> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    return settingsService.listSessions(context.supabase, context.userId);
  });

export const registerSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => registerSessionSchema.parse(input))
  .handler(async ({ data, context }): Promise<SessionRecord[]> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    return settingsService.registerSession(context.supabase, context.userId, data);
  });

export const revokeSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<MutationResult> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    await settingsService.revokeSession(context.supabase, context.userId, data.id);
    return { ok: true };
  });

export const revokeOtherSessions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MutationResult> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    await settingsService.revokeOtherSessions(context.supabase, context.userId);
    return { ok: true };
  });

export const listConnectedAccounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ConnectedAccountRecord[]> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    return settingsService.listConnectedAccounts(context.supabase, context.userId);
  });

export const connectAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => connectAccountSchema.parse(input))
  .handler(async ({ data, context }): Promise<ConnectedAccountRecord> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    return settingsService.connectAccount(context.supabase, context.userId, data);
  });

export const disconnectAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => providerSchema.parse(input))
  .handler(async ({ data, context }): Promise<MutationResult> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    await settingsService.disconnectAccount(context.supabase, context.userId, data.provider);
    return { ok: true };
  });

export const listAuditLog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => auditLogQuerySchema.parse(input))
  .handler(async ({ data, context }): Promise<Paginated<AuditEntryRecord>> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    return settingsService.listAudit(context.supabase, context.userId, data);
  });

export const changePassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => changePasswordSchema.parse(input))
  .handler(async ({ data, context }): Promise<MutationResult> => {
    const { error } = await context.supabase.auth.updateUser({ password: data.password });
    if (error) throw new Error(error.message);
    const { settingsService } = await import("@/lib/services/settings.service.server");
    await settingsService.recordPasswordChange(context.supabase, context.userId);
    return { ok: true };
  });

export const exportMyData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<DataExportResult> => {
    const { settingsService } = await import("@/lib/services/settings.service.server");
    return settingsService.exportData(context.supabase, context.userId);
  });

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => deleteAccountSchema.parse(input))
  .handler(async ({ data, context }): Promise<MutationResult> => {
    const { accountService } = await import("@/lib/services/account.service.server");
    await accountService.deleteAccount(context.supabase, context.userId, data.reason);
    return { ok: true };
  });
