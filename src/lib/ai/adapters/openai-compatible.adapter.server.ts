import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { NoObjectGeneratedError, Output, generateText } from "ai";
import type { z } from "zod";

import {
  AiProviderError,
  aiFailureMessage,
  type AiFailureKind,
  type AiProviderId,
  type AiTextProvider,
  type StructuredRequest,
  type StructuredResponse,
} from "@/lib/ai/provider";

export type OpenAiCompatibleAdapterConfig = {
  id: AiProviderId;
  /** OpenAI-compatible base URL, e.g. https://api.openai.com/v1 */
  baseURL: string;
  defaultModel: string;
  apiKey?: string;
  /** Extra headers (used by gateways that authenticate off-band). */
  headers?: Record<string, string>;
  /** OpenAI-style strict json_schema support. */
  structuredOutputs?: boolean;
};

function statusOf(error: unknown): number | undefined {
  if (error && typeof error === "object") {
    const candidate = error as { statusCode?: unknown; status?: unknown };
    if (typeof candidate.statusCode === "number") return candidate.statusCode;
    if (typeof candidate.status === "number") return candidate.status;
  }
  return undefined;
}

function kindOf(error: unknown): { kind: AiFailureKind; status: number } {
  if (NoObjectGeneratedError.isInstance(error)) return { kind: "invalid_output", status: 502 };
  const status = statusOf(error);
  if (status === 429) return { kind: "rate_limited", status };
  if (status === 402) return { kind: "payment_required", status };
  if (status === 401 || status === 403) return { kind: "unauthorized", status: status };
  if (status === 400 || status === 422) return { kind: "bad_request", status };
  return { kind: "unavailable", status: status ?? 503 };
}

/**
 * Adapter for every provider exposing an OpenAI-compatible chat API: OpenAI,
 * Gemini (OpenAI endpoint), Claude (OpenAI-compatible endpoint), DeepSeek,
 * Ollama and the Lovable AI Gateway. Only transport lives here — no prompts and
 * no business rules.
 */
export function createOpenAiCompatibleProvider(
  config: OpenAiCompatibleAdapterConfig,
): AiTextProvider {
  const provider = createOpenAICompatible({
    name: config.id,
    baseURL: config.baseURL,
    supportsStructuredOutputs: config.structuredOutputs ?? false,
    ...(config.apiKey ? { apiKey: config.apiKey } : {}),
    ...(config.headers ? { headers: config.headers } : {}),
  });

  return {
    id: config.id,
    defaultModel: config.defaultModel,

    async generateStructured<Schema extends z.ZodTypeAny>(
      request: StructuredRequest<Schema>,
    ): Promise<StructuredResponse<z.infer<Schema>>> {
      const modelId = request.model ?? config.defaultModel;

      try {
        const { output } = await generateText({
          model: provider(modelId),
          system: request.system,
          prompt: request.prompt,
          output: Output.object({ schema: request.schema }),
        });
        return { output: output as z.infer<Schema>, model: modelId, providerId: config.id };
      } catch (error) {
        // A schema-mismatch response still carries the raw text; try to salvage it.
        if (NoObjectGeneratedError.isInstance(error) && error.text) {
          const salvaged = salvage(request.schema, error.text);
          if (salvaged.ok) return { output: salvaged.value, model: modelId, providerId: config.id };
        }

        const { kind, status } = kindOf(error);

        // Fallback parsing path: some models ignore json_schema but happily
        // return raw JSON in plain text. Ask once more without the schema and
        // parse the reply ourselves before giving up.
        if (kind === "invalid_output") {
          const recovered = await plainJsonAttempt(provider(modelId), request);
          if (recovered.ok) {
            return { output: recovered.value, model: modelId, providerId: config.id };
          }
        }

        console.error(`[ai:${config.id}] structured generation failed`, {
          kind,
          status,
          model: modelId,
        });
        throw new AiProviderError({
          message: aiFailureMessage(kind),
          kind,
          status,
          providerId: config.id,
        });
      }
    },
  };
}

/** Schema-free retry: request bare JSON text, then parse and validate it. */
async function plainJsonAttempt<Schema extends z.ZodTypeAny>(
  model: Parameters<typeof generateText>[0]["model"],
  request: StructuredRequest<Schema>,
): Promise<{ ok: true; value: z.infer<Schema> } | { ok: false }> {
  try {
    const { text } = await generateText({
      model,
      system: `${request.system}

OUTPUT FORMAT: reply with a single minified JSON object and nothing else. No markdown, no code fences, no commentary.`,
      prompt: request.prompt,
    });
    return salvage(request.schema, text);
  } catch {
    return { ok: false };
  }
}

function salvage<Schema extends z.ZodTypeAny>(
  schema: Schema,
  text: string,
): { ok: true; value: z.infer<Schema> } | { ok: false } {
  // Tolerate code fences and prose around the object.
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return { ok: false };
  try {
    const parsed = schema.safeParse(JSON.parse(text.slice(start, end + 1)));
    return parsed.success ? { ok: true, value: parsed.data } : { ok: false };
  } catch {
    return { ok: false };
  }
}
