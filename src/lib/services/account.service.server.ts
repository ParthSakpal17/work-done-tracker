import type { Db } from "@/lib/repositories/base.server";
import { settingsRepository } from "@/lib/repositories/settings.repository.server";

/**
 * Account lifecycle operations that need privileged access.
 * Owned data is removed through the caller's own RLS-scoped client first, so a
 * failure can never delete another user's rows.
 */
export const accountService = {
  async deleteAccount(db: Db, userId: string, reason: string): Promise<void> {
    await settingsRepository.appendAudit(db, userId, {
      action: "account.delete_requested",
      category: "account",
      description: reason ? `Reason: ${reason}` : "No reason given",
    });

    const { storageRepository } = await import("@/lib/repositories/storage.repository.server");
    const { data: resumes } = await db.from("resumes").select("storage_path").eq("user_id", userId);
    const paths = ((resumes ?? []) as { storage_path?: string }[])
      .map((row) => row.storage_path)
      .filter((path): path is string => typeof path === "string" && path.length > 0);
    if (paths.length > 0) {
      // Storage cleanup is best effort; auth deletion must still proceed.
      await Promise.all(
        paths.map((path) => storageRepository.remove(db, path).catch(() => undefined)),
      );
    }

    // Ordered by foreign-key dependency.
    const ownedTables = [
      "analyses",
      "job_description_versions",
      "job_descriptions",
      "resume_parsed_data",
      "resumes",
      "api_keys",
      "user_sessions",
      "connected_accounts",
      "user_preferences",
      "usage_counters",
      "credit_ledger",
      "payments",
      "invoices",
      "subscription_events",
      "subscriptions",
      "audit_log",
    ];

    for (const table of ownedTables) {
      await db.from(table).delete().eq("user_id", userId);
    }
    await db.from("profiles").delete().eq("id", userId);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) throw new Error(error.message);
  },
};
