/**
 * Server-side configuration. Read lazily (inside handlers) because the runtime
 * injects environment variables per request.
 */

import { AI_PROVIDER_IDS, type AiProviderId } from "@/lib/ai/provider";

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

export type AiProviderRuntimeConfig = {
  id: AiProviderId;
  baseUrl: string;
  model: string;
  apiKey: string;
};

/** Per-provider defaults. Every value stays overridable through the environment. */
const PROVIDER_DEFAULTS: Record<
  AiProviderId,
  { baseUrl: string; model: string; keyEnv: string; keyRequired: boolean }
> = {
  lovable: {
    baseUrl: "https://ai.gateway.lovable.dev/v1",
    model: "google/gemini-3.6-flash",
    keyEnv: "LOVABLE_API_KEY",
    keyRequired: true,
  },
  openai: {
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-5.4-mini",
    keyEnv: "OPENAI_API_KEY",
    keyRequired: true,
  },
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-2.5-flash",
    keyEnv: "GEMINI_API_KEY",
    keyRequired: true,
  },
  claude: {
    baseUrl: "https://api.anthropic.com/v1",
    model: "claude-sonnet-4-5",
    keyEnv: "ANTHROPIC_API_KEY",
    keyRequired: true,
  },
  deepseek: {
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
    keyEnv: "DEEPSEEK_API_KEY",
    keyRequired: true,
  },
  ollama: {
    baseUrl: "http://127.0.0.1:11434/v1",
    model: "llama3.1",
    keyEnv: "OLLAMA_API_KEY",
    keyRequired: false,
  },
};

function resolveProviderId(preferred?: string): AiProviderId {
  const candidate = (preferred ?? optional("AI_PROVIDER") ?? "lovable").trim().toLowerCase();
  return (AI_PROVIDER_IDS as readonly string[]).includes(candidate)
    ? (candidate as AiProviderId)
    : "lovable";
}

/**
 * Resolves transport settings for the active provider. Nothing is hardcoded at
 * the call site: id, base URL, model and credentials all come from env.
 */
export function getAiProviderConfig(preferred?: string): AiProviderRuntimeConfig {
  const id = resolveProviderId(preferred);
  const defaults = PROVIDER_DEFAULTS[id];
  const upper = id.toUpperCase();

  return {
    id,
    baseUrl: optional(`AI_${upper}_BASE_URL`) ?? defaults.baseUrl,
    model: optional(`AI_${upper}_MODEL`) ?? optional("AI_ANALYSIS_MODEL") ?? defaults.model,
    apiKey: defaults.keyRequired ? required(defaults.keyEnv) : (optional(defaults.keyEnv) ?? ""),
  };
}
