import { getServerConfig } from "@/config/server.config";
import type { PlanState } from "@/lib/dto";
import type { Db } from "@/lib/repositories/base.server";
import { usageRepository } from "@/lib/repositories/usage.repository.server";

const PAID_STATUSES = new Set(["active", "trialing"]);

export class QuotaExceededError extends Error {
  constructor(limit: number) {
    super(`You've used all ${limit} free analyses this month. Upgrade to Pro for unlimited analyses.`);
    this.name = "QuotaExceededError";
  }
}

export function currentPeriodStart(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

export function isPaidPlan(plan: string, status: string): boolean {
  return plan !== "free" && PAID_STATUSES.has(status);
}

export const usageService = {
  async getPlanState(db: Db, userId: string): Promise<PlanState> {
    const periodStart = currentPeriodStart();
    const [subscription, analysesUsed] = await Promise.all([
      usageRepository.findSubscription(db, userId),
      usageRepository.findAnalysesUsed(db, userId, periodStart),
    ]);

    const plan = subscription?.plan ?? "free";
    const status = subscription?.status ?? "active";
    const limit = isPaidPlan(plan, status) ? null : getServerConfig().freeAnalysesPerMonth;

    return {
      plan,
      status,
      currentPeriodEnd: subscription?.currentPeriodEnd ?? null,
      analysesUsed,
      limit,
      remaining: limit === null ? null : Math.max(0, limit - analysesUsed),
      periodStart,
    };
  },

  async assertWithinQuota(db: Db, userId: string): Promise<PlanState> {
    const state = await this.getPlanState(db, userId);
    if (state.limit !== null && state.analysesUsed >= state.limit) {
      throw new QuotaExceededError(state.limit);
    }
    return state;
  },

  async recordAnalysis(db: Db, userId: string): Promise<void> {
    await usageRepository.increment(db, userId, currentPeriodStart());
  },
};
