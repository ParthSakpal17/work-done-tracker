import { num, nullableStr, str, type Db, type Row } from "@/lib/repositories/base.server";

export const usageRepository = {
  async findSubscription(db: Db, userId: string) {
    const { data } = await db
      .from("subscriptions")
      .select("plan, status, current_period_end")
      .eq("user_id", userId)
      .maybeSingle();
    if (!data) return null;
    const row = data as Row;
    return {
      plan: str(row, "plan", "free"),
      status: str(row, "status", "active"),
      currentPeriodEnd: nullableStr(row, "current_period_end"),
    };
  },

  async findAnalysesUsed(db: Db, userId: string, periodStart: string): Promise<number> {
    const { data } = await db
      .from("usage_counters")
      .select("analyses_used")
      .eq("user_id", userId)
      .eq("period_start", periodStart)
      .maybeSingle();
    return data ? num(data as Row, "analyses_used") : 0;
  },

  async increment(db: Db, userId: string, periodStart: string): Promise<void> {
    const { error } = await db.rpc("increment_analysis_usage", {
      _user_id: userId,
      _period_start: periodStart,
    });
    if (error) throw new Error(error.message);
  },
};
