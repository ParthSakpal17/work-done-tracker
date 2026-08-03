import type { z } from "zod";

/** Supported provider ids. Adding one never touches business logic. */
export const AI_PROVIDER_IDS = [
  "lovable",
  "openai",
  "gemini",
  "claude",
  "deepseek",
  "ollama",
] as const;

export type AiProviderId = (typeof AI_PROVIDER_IDS)[number];

export const AI_PROVIDER_LABELS: Record<AiProviderId, string> = {
  lovable: "Lovable AI",
  openai: "OpenAI",
  gemini: "Google Gemini",
  claude: "Anthropic Claude",
  deepseek: "DeepSeek",
  ollama: "Ollama (self-hosted)",
};

/** Errors the UI can act on, independent of which provider produced them. */
export type AiFailureKind =
  | "rate_limited"
  | "payment_required"
  | "unauthorized"
  | "bad_request"
  | "unavailable"
  | "invalid_output";

export class AiProviderError extends Error {
  readonly kind: AiFailureKind;
  readonly status: number;
  readonly providerId: AiProviderId;

  constructor(params: {
    message: string;
    kind: AiFailureKind;
    status: number;
    providerId: AiProviderId;
  }) {
    super(params.message);
    this.name = "AiProviderError";
    this.kind = params.kind;
    this.status = params.status;
    this.providerId = params.providerId;
  }
}

export type StructuredRequest<Schema extends z.ZodTypeAny> = {
  system: string;
  prompt: string;
  schema: Schema;
  /** Overrides the provider's configured default model. */
  model?: string;
};

export type StructuredResponse<Output> = {
  output: Output;
  model: string;
  providerId: AiProviderId;
};

/**
 * The only contract business logic depends on. Each provider adapter maps its
 * own transport, auth and error shapes onto this interface.
 */
export type AiTextProvider = {
  readonly id: AiProviderId;
  readonly defaultModel: string;
  generateStructured<Schema extends z.ZodTypeAny>(
    request: StructuredRequest<Schema>,
  ): Promise<StructuredResponse<z.infer<Schema>>>;
};

/** Provider-agnostic message for a failure kind. */
export function aiFailureMessage(kind: AiFailureKind): string {
  switch (kind) {
    case "rate_limited":
      return "The AI service is busy right now. Please try again in a moment.";
    case "payment_required":
      return "AI credits are exhausted for this workspace. Add credits to continue running analyses.";
    case "unauthorized":
      return "The AI provider rejected the configured credentials.";
    case "bad_request":
      return "The AI provider rejected this request. Please try again with a shorter resume or job description.";
    case "invalid_output":
      return "The AI returned an unusable result. Please try again.";
    default:
      return "The AI service is unavailable right now. Please try again shortly.";
  }
}

/** Whether another attempt can plausibly succeed. */
export function isRetryable(kind: AiFailureKind): boolean {
  return kind === "unavailable" || kind === "invalid_output";
}
