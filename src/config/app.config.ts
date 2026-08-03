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

export type AppConfig = {
  appName: string;
  supportEmail: string;
  resumeBucket: string;
  maxResumeBytes: number;
  freeAnalysesPerMonth: number;
  proPriceLabel: string;
};

export const appConfig: AppConfig = {
  appName: readEnv("VITE_APP_NAME") ?? "ResumeRank AI",
  supportEmail: readEnv("VITE_SUPPORT_EMAIL") ?? "support@resumerank.ai",
  resumeBucket: readEnv("VITE_RESUME_BUCKET") ?? "resumes",
  maxResumeBytes: readNumber("VITE_MAX_RESUME_BYTES", 10 * 1024 * 1024),
  freeAnalysesPerMonth: readNumber("VITE_FREE_ANALYSES_PER_MONTH", 3),
  proPriceLabel: readEnv("VITE_PRO_PRICE_LABEL") ?? "$19/mo",
};
