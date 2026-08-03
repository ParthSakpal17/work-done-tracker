import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Verifies the caller is an admin using the request-scoped user client. */
async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error) throw new Error(error.message);
  if (data !== true) throw new Error("Forbidden");
}

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);

    const [profiles, analyses, resumes, subscriptions] = await Promise.all([
      context.supabase.from("profiles").select("id", { count: "exact", head: true }),
      context.supabase.from("analyses").select("id, ats_score, created_at"),
      context.supabase.from("resumes").select("id", { count: "exact", head: true }),
      context.supabase.from("subscriptions").select("plan, status"),
    ]);

    const analysisRows = (analyses.data ?? []) as Array<{ ats_score: number; created_at: string }>;
    const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recent = analysisRows.filter((row) => new Date(row.created_at).getTime() >= since);
    const averageScore = analysisRows.length
      ? Math.round(analysisRows.reduce((sum, row) => sum + Number(row.ats_score), 0) / analysisRows.length)
      : 0;

    const subRows = (subscriptions.data ?? []) as Array<{ plan: string; status: string }>;
    const paidCount = subRows.filter(
      (row) => row.plan !== "free" && (row.status === "active" || row.status === "trialing"),
    ).length;

    return {
      totalUsers: profiles.count ?? 0,
      totalResumes: resumes.count ?? 0,
      totalAnalyses: analysisRows.length,
      analysesLast30Days: recent.length,
      averageScore,
      paidSubscribers: paidCount,
    };
  });

export const listAdminUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);

    const [{ data: profiles }, { data: roles }, { data: subs }, { data: analyses }] =
      await Promise.all([
        context.supabase
          .from("profiles")
          .select("id, full_name, created_at")
          .order("created_at", { ascending: false })
          .limit(500),
        context.supabase.from("user_roles").select("user_id, role"),
        context.supabase.from("subscriptions").select("user_id, plan, status"),
        context.supabase.from("analyses").select("user_id"),
      ]);

    const roleMap = new Map<string, string[]>();
    for (const row of roles ?? []) {
      const list = roleMap.get(row.user_id as string) ?? [];
      list.push(row.role as string);
      roleMap.set(row.user_id as string, list);
    }

    const subMap = new Map<string, { plan: string; status: string }>();
    for (const row of subs ?? []) {
      subMap.set(row.user_id as string, {
        plan: row.plan as string,
        status: row.status as string,
      });
    }

    const analysisCounts = new Map<string, number>();
    for (const row of analyses ?? []) {
      const key = row.user_id as string;
      analysisCounts.set(key, (analysisCounts.get(key) ?? 0) + 1);
    }

    return (profiles ?? []).map((row) => ({
      id: row.id as string,
      fullName: (row.full_name as string | null) ?? "",
      createdAt: row.created_at as string,
      roles: roleMap.get(row.id as string) ?? ["user"],
      plan: subMap.get(row.id as string)?.plan ?? "free",
      status: subMap.get(row.id as string)?.status ?? "active",
      analysisCount: analysisCounts.get(row.id as string) ?? 0,
    }));
  });
