import type { AdminOverview, AdminUserRow } from "@/lib/dto";
import { num, nullableStr, str, type Db, type Row } from "@/lib/repositories/base.server";

const PAID_STATUSES = new Set(["active", "trialing"]);

export const adminRepository = {
  async overview(db: Db): Promise<AdminOverview> {
    const [profiles, analyses, resumes, subscriptions] = await Promise.all([
      db.from("profiles").select("id", { count: "exact", head: true }),
      db.from("analyses").select("id, ats_score, created_at"),
      db.from("resumes").select("id", { count: "exact", head: true }),
      db.from("subscriptions").select("plan, status"),
    ]);

    const analysisRows = ((analyses.data ?? []) as Row[]).map((row) => ({
      score: num(row, "ats_score"),
      createdAt: str(row, "created_at"),
    }));

    const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recent = analysisRows.filter((row) => new Date(row.createdAt).getTime() >= since);
    const averageScore = analysisRows.length
      ? Math.round(analysisRows.reduce((sum, row) => sum + row.score, 0) / analysisRows.length)
      : 0;

    const paidSubscribers = ((subscriptions.data ?? []) as Row[]).filter(
      (row) => str(row, "plan", "free") !== "free" && PAID_STATUSES.has(str(row, "status")),
    ).length;

    return {
      totalUsers: profiles.count ?? 0,
      totalResumes: resumes.count ?? 0,
      totalAnalyses: analysisRows.length,
      analysesLast30Days: recent.length,
      averageScore,
      paidSubscribers,
    };
  },

  async users(db: Db, limit = 500): Promise<AdminUserRow[]> {
    const [{ data: profiles }, { data: roles }, { data: subs }, { data: analyses }] = await Promise.all([
      db
        .from("profiles")
        .select("id, full_name, created_at")
        .order("created_at", { ascending: false })
        .limit(limit),
      db.from("user_roles").select("user_id, role"),
      db.from("subscriptions").select("user_id, plan, status"),
      db.from("analyses").select("user_id"),
    ]);

    const roleMap = new Map<string, string[]>();
    for (const row of (roles ?? []) as Row[]) {
      const userId = str(row, "user_id");
      roleMap.set(userId, [...(roleMap.get(userId) ?? []), str(row, "role")]);
    }

    const subMap = new Map<string, { plan: string; status: string }>();
    for (const row of (subs ?? []) as Row[]) {
      subMap.set(str(row, "user_id"), {
        plan: str(row, "plan", "free"),
        status: str(row, "status", "active"),
      });
    }

    const counts = new Map<string, number>();
    for (const row of (analyses ?? []) as Row[]) {
      const userId = str(row, "user_id");
      counts.set(userId, (counts.get(userId) ?? 0) + 1);
    }

    return ((profiles ?? []) as Row[]).map((row) => {
      const id = str(row, "id");
      const sub = subMap.get(id);
      return {
        id,
        fullName: nullableStr(row, "full_name") ?? "",
        createdAt: str(row, "created_at"),
        roles: roleMap.get(id) ?? ["user"],
        plan: sub?.plan ?? "free",
        status: sub?.status ?? "active",
        analysisCount: counts.get(id) ?? 0,
      };
    });
  },
};
