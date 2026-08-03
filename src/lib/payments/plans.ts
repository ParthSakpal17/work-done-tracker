/**
 * Plan catalog — client-safe and provider agnostic.
 *
 * Prices, limits and trial length come from configuration so the catalog can be
 * repriced without code changes and mapped onto any payment provider.
 */
import { appConfig } from "@/config/app.config";

export const BILLING_INTERVALS = ["month", "year"] as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export const PLAN_IDS = ["free", "pro", "business"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export type PlanDefinition = {
  id: PlanId;
  name: string;
  tagline: string;
  /** Amount in major currency units per interval. `0` means free. */
  prices: Record<BillingInterval, number>;
  currency: string;
  /** `null` = unlimited analyses. */
  analysesPerMonth: number | null;
  /** Credits granted on each billing cycle. */
  creditsPerCycle: number;
  trialDays: number;
  features: string[];
  highlight?: boolean;
};

const { pricing } = appConfig;

export const PLAN_CATALOG: readonly PlanDefinition[] = [
  {
    id: "free",
    name: "Free",
    tagline: "Try the full analysis engine.",
    prices: { month: 0, year: 0 },
    currency: pricing.currency,
    analysesPerMonth: appConfig.freeAnalysesPerMonth,
    creditsPerCycle: appConfig.freeAnalysesPerMonth,
    trialDays: 0,
    features: [
      `${appConfig.freeAnalysesPerMonth} AI analyses per month`,
      "ATS score with keyword gaps",
      "PDF report downloads",
      "Resume and job libraries",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "For active job seekers.",
    prices: { month: pricing.pro.month, year: pricing.pro.year },
    currency: pricing.currency,
    analysesPerMonth: null,
    creditsPerCycle: pricing.pro.credits,
    trialDays: pricing.trialDays,
    features: [
      "Unlimited AI analyses",
      "Full history, timelines and comparisons",
      "Priority AI processing",
      "Improvement checklists and exports",
      "Email support",
    ],
    highlight: true,
  },
  {
    id: "business",
    name: "Business",
    tagline: "For teams and recruiters.",
    prices: { month: pricing.business.month, year: pricing.business.year },
    currency: pricing.currency,
    analysesPerMonth: null,
    creditsPerCycle: pricing.business.credits,
    trialDays: pricing.trialDays,
    features: [
      "Everything in Pro",
      "Bulk analysis and bulk export",
      "Admin overview and seat reporting",
      "Shareable branded reports",
      "Priority support",
    ],
  },
];

const RANK: Record<PlanId, number> = { free: 0, pro: 1, business: 2 };

export function isPlanId(value: string): value is PlanId {
  return (PLAN_IDS as readonly string[]).includes(value);
}

export function planById(id: string): PlanDefinition {
  const found = PLAN_CATALOG.find((plan) => plan.id === id);
  return found ?? (PLAN_CATALOG[0] as PlanDefinition);
}

export function planRank(id: string): number {
  return isPlanId(id) ? RANK[id] : 0;
}

/** Upgrade vs downgrade is derived from the catalog, never hardcoded per provider. */
export function planChangeKind(from: string, to: string): "upgrade" | "downgrade" | "same" {
  const delta = planRank(to) - planRank(from);
  if (delta > 0) return "upgrade";
  if (delta < 0) return "downgrade";
  return "same";
}

export function planPrice(plan: PlanDefinition, interval: BillingInterval): number {
  return plan.prices[interval];
}

/** Effective monthly cost, used to show yearly savings. */
export function monthlyEquivalent(plan: PlanDefinition, interval: BillingInterval): number {
  return interval === "year" ? plan.prices.year / 12 : plan.prices.month;
}

export function yearlySavingsPercent(plan: PlanDefinition): number {
  const yearlyAtMonthly = plan.prices.month * 12;
  if (yearlyAtMonthly <= 0 || plan.prices.year <= 0) return 0;
  return Math.max(0, Math.round((1 - plan.prices.year / yearlyAtMonthly) * 100));
}
