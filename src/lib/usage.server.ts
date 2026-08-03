import type { SupabaseClient } from "@supabase/supabase-js";

import { FREE_PLAN_ANALYSES_PER_MONTH } from "@/lib/schemas";

type Db = SupabaseClient<any, "public", any>;

export type PlanState = {
  plan: string;
  status: string;
  currentPeriodEnd: string | null;
  analysesUsed: number;
  limit: number | null;
  remaining: number | null;
  periodStart: string;
};

export function currentPeriodStart(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

export function isPaidPlan(plan: string, status: string) {
  return plan !== "free" && (status === "active" || status === "trialing");
}

export async function loadPlanState(supabase: Db, userId: string): Promise<PlanState> {
  const periodStart = currentPeriodStart();

  const [{ data: subscription }, { data: counter }] = await Promise.all([
    supabase
      .from("subscriptions")
      .select("plan, status, current_period_end")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("usage_counters")
      .select("analyses_used")
      .eq("user_id", userId)
      .eq("period_start", periodStart)
      .maybeSingle(),
  ]);

  const plan = subscription?.plan ?? "free";
  const status = subscription?.status ?? "active";
  const analysesUsed = counter?.analyses_used ?? 0;
  const unlimited = isPaidPlan(plan, status);
  const limit = unlimited ? null : FREE_PLAN_ANALYSES_PER_MONTH;

  return {
    plan,
    status,
    currentPeriodEnd: subscription?.current_period_end ?? null,
    analysesUsed,
    limit,
    remaining: limit === null ? null : Math.max(0, limit - analysesUsed),
    periodStart,
  };
}

export class QuotaExceededError extends Error {
  constructor(limit: number) {
    super(
      `You've used all ${limit} free analyses this month. Upgrade to Pro for unlimited analyses.`,
    );
    this.name = "QuotaExceededError";
  }
}

export async function assertWithinQuota(supabase: Db, userId: string) {
  const state = await loadPlanState(supabase, userId);
  if (state.limit !== null && state.analysesUsed >= state.limit) {
    throw new QuotaExceededError(state.limit);
  }
  return state;
}

export async function incrementUsage(supabase: Db, userId: string) {
  const periodStart = currentPeriodStart();
  const { error } = await supabase.rpc("increment_analysis_usage", {
    _user_id: userId,
    _period_start: periodStart,
  });
  if (error) throw error;
}
