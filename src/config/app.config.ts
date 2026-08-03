/**
 * Client-safe application configuration.
 *
 * Every value comes from an environment variable so the app can be pointed at
 * any PostgreSQL-compatible backend / storage provider without code changes.
 */

function readEnv(key: string): string | undefined {
  const value = (import.meta.env as Record<string, string | undefined>)[key];
  return value && value.length > 0 ? value : undefined;
}

function readNumber(key: string, fallback: number): number {
  const raw = readEnv(key);
  const parsed = raw ? Number(raw) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export type PricingConfig = {
  currency: string;
  trialDays: number;
  pro: { month: number; year: number; credits: number };
  business: { month: number; year: number; credits: number };
};

export type AppConfig = {
  appName: string;
  supportEmail: string;
  resumeBucket: string;
  maxResumeBytes: number;
  freeAnalysesPerMonth: number;
  proPriceLabel: string;
  paymentProvider: string;
  pricing: PricingConfig;
};

export const appConfig: AppConfig = {
  appName: readEnv("VITE_APP_NAME") ?? "ResumeRank AI",
  supportEmail: readEnv("VITE_SUPPORT_EMAIL") ?? "support@resumerank.ai",
  resumeBucket: readEnv("VITE_RESUME_BUCKET") ?? "resumes",
  maxResumeBytes: readNumber("VITE_MAX_RESUME_BYTES", 10 * 1024 * 1024),
  freeAnalysesPerMonth: readNumber("VITE_FREE_ANALYSES_PER_MONTH", 3),
  proPriceLabel: readEnv("VITE_PRO_PRICE_LABEL") ?? "$19/mo",
  paymentProvider: readEnv("VITE_PAYMENT_PROVIDER") ?? "manual",
  pricing: {
    currency: readEnv("VITE_BILLING_CURRENCY") ?? "USD",
    trialDays: readNumber("VITE_TRIAL_DAYS", 14),
    pro: {
      month: readNumber("VITE_PLAN_PRO_MONTH", 19),
      year: readNumber("VITE_PLAN_PRO_YEAR", 182),
      credits: readNumber("VITE_PLAN_PRO_CREDITS", 200),
    },
    business: {
      month: readNumber("VITE_PLAN_BUSINESS_MONTH", 49),
      year: readNumber("VITE_PLAN_BUSINESS_YEAR", 470),
      credits: readNumber("VITE_PLAN_BUSINESS_CREDITS", 1000),
    },
  },
};
