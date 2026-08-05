import { createOpenAiCompatibleProvider } from "@/lib/ai/adapters/openai-compatible.adapter.server";
import {
  AI_PROVIDER_IDS,
  AiProviderError,
  type AiProviderId,
  type AiTextProvider,
} from "@/lib/ai/provider";
import { getAiProviderConfig, type AiProviderRuntimeConfig } from "@/config/server.config";

type Factory = (config: AiProviderRuntimeConfig) => AiTextProvider;

/**
 * Provider registry. To support another vendor, add a factory here — services,
 * repositories and pages stay untouched.
 */
const FACTORIES: Record<AiProviderId, Factory> = {
  lovable: (config) =>
    createOpenAiCompatibleProvider({
      id: "lovable",
      baseURL: config.baseUrl,
      defaultModel: config.model,
      // The Lovable gateway authenticates off-band via header, not `apiKey`.
      headers: {
        "Lovable-API-Key": config.apiKey,
        "X-Lovable-AIG-SDK": "vercel-ai-sdk",
      },
      // The gateway supports OpenAI strict json_schema; without this the model
      // replies in prose and structured parsing fails.
      structuredOutputs: true,
    }),

  openai: (config) =>
    createOpenAiCompatibleProvider({
      id: "openai",
      baseURL: config.baseUrl,
      defaultModel: config.model,
      apiKey: config.apiKey,
      structuredOutputs: true,
    }),

  gemini: (config) =>
    createOpenAiCompatibleProvider({
      id: "gemini",
      baseURL: config.baseUrl,
      defaultModel: config.model,
      apiKey: config.apiKey,
    }),

  claude: (config) =>
    createOpenAiCompatibleProvider({
      id: "claude",
      baseURL: config.baseUrl,
      defaultModel: config.model,
      apiKey: config.apiKey,
    }),

  deepseek: (config) =>
    createOpenAiCompatibleProvider({
      id: "deepseek",
      baseURL: config.baseUrl,
      defaultModel: config.model,
      apiKey: config.apiKey,
    }),

  // Local runtimes need no credentials.
  ollama: (config) =>
    createOpenAiCompatibleProvider({
      id: "ollama",
      baseURL: config.baseUrl,
      defaultModel: config.model,
      ...(config.apiKey ? { apiKey: config.apiKey } : {}),
    }),
};

/** Resolves the configured provider. Called inside handlers only. */
export function resolveAiProvider(preferred?: string): AiTextProvider {
  const config = getAiProviderConfig(preferred);
  const factory = FACTORIES[config.id];
  if (!factory) {
    throw new AiProviderError({
      message: `AI provider "${config.id}" is not registered.`,
      kind: "bad_request",
      status: 500,
      providerId: "lovable",
    });
  }
  return factory(config);
}

export function isSupportedProviderId(value: string): value is AiProviderId {
  return (AI_PROVIDER_IDS as readonly string[]).includes(value);
}
