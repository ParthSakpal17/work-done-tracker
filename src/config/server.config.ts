/**
 * Server-side configuration. Read lazily (inside handlers) because the runtime
 * injects environment variables per request.
 */

function optional(key: string): string | undefined {
  const value = process.env[key];
  return value && value.length > 0 ? value : undefined;
}

function required(key: string): string {
  const value = optional(key);
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

function number(key: string, fallback: number): number {
  const raw = optional(key);
  const parsed = raw ? Number(raw) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export type ServerConfig = {
  resumeBucket: string;
  freeAnalysesPerMonth: number;
  minResumeChars: number;
  maxResumeChars: number;
};

export function getServerConfig(): ServerConfig {
  return {
    resumeBucket: optional("RESUME_BUCKET") ?? "resumes",
    freeAnalysesPerMonth: number("FREE_ANALYSES_PER_MONTH", 3),
    minResumeChars: number("MIN_RESUME_CHARS", 200),
    maxResumeChars: number("MAX_RESUME_CHARS", 60000),
  };
}

export function getAiConfig() {
  return {
    apiKey: required("LOVABLE_API_KEY"),
    model: optional("AI_ANALYSIS_MODEL"),
  };
}
