/**
 * Provider-agnostic resume optimizer. Depends only on the AiTextProvider
 * contract, so any registered provider (OpenAI, Gemini, Claude, DeepSeek,
 * Ollama, Lovable) can serve it without touching business logic.
 */
import {
  AiProviderError,
  aiFailureMessage,
  isRetryable,
  type AiFailureKind,
  type AiProviderId,
} from "@/lib/ai/provider";
import { resolveAiProvider } from "@/lib/ai/registry.server";
import { OPTIMIZER_ACTIONS_BY_ID } from "@/lib/optimizer/actions";
import { computeOptimizationMetrics } from "@/lib/optimizer/metrics";
import { applyHeuristicRewrite } from "@/lib/optimizer/heuristics";
import {
  optimizationResultSchema,
  type OptimizationVariant,
  type OptimizerActionId,
} from "@/lib/schemas";

const MAX_ATTEMPTS = 3;
const BACKOFF_MS = [400, 1200];
const HEURISTIC_MODEL = "heuristic-fallback";
const MAX_CONTENT_CHARS = 40000;

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function canRetry(kind: AiFailureKind): boolean {
  return isRetryable(kind) || kind === "rate_limited";
}

export class OptimizerError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "OptimizerError";
    this.status = status;
  }
}

const SYSTEM_PROMPT = `You are an elite resume writer and ATS specialist. You rewrite resumes so they pass applicant tracking systems and impress human reviewers.

Absolute rules:
- Output plain text only. No markdown, no HTML, no tables, no columns, no emojis, no graphics.
- Use "- " for bullets, one bullet per line, and ALL-CAPS-free section headings on their own line.
- Never invent employers, titles, dates, degrees, certifications, metrics or technologies. Only rephrase, restructure and sharpen what the source resume already contains.
- Keep the candidate's contact details exactly as written.
- Preserve chronology and every real fact.
- Every returned variant must be a COMPLETE resume, not a fragment or a diff.

For each variant return:
- label: a 2-4 word name describing that variant's angle.
- content: the complete rewritten resume as plain text.
- changes: short concrete statements of what you changed, most impactful first.
- keywords_added: target keywords you incorporated because the experience supports them.
- weak_words_removed: weak or filler phrases you eliminated.
- notes: one or two sentences addressed to the candidate about the trade-offs of this variant.`;

function buildPrompt(params: {
  action: OptimizerActionId;
  content: string;
  jobTitle: string;
  keywords: string[];
  missingKeywords: string[];
  weakPhrases: string[];
  variants: number;
  instructions: string;
}) {
  const action = OPTIMIZER_ACTIONS_BY_ID[params.action];
  const target = params.jobTitle
    ? `TARGET ROLE: ${params.jobTitle}`
    : "TARGET ROLE: not specified — optimise for the candidate's own field.";

  return `TASK: ${action.label}
${action.instruction}

${target}

TARGET KEYWORDS (from the job description): ${params.keywords.slice(0, 60).join(", ") || "none provided"}
KEYWORDS CURRENTLY MISSING FROM THE RESUME: ${params.missingKeywords.slice(0, 40).join(", ") || "none"}
WEAK PHRASES DETECTED IN THE RESUME: ${params.weakPhrases.join(", ") || "none"}
${params.instructions ? `\nEXTRA INSTRUCTIONS FROM THE CANDIDATE: ${params.instructions}` : ""}

Return exactly ${params.variants} distinct variant${params.variants === 1 ? "" : "s"}${
    params.variants > 1 ? ", each taking a meaningfully different angle (for example: concise vs detailed, leadership-led vs hands-on technical)" : ""
  }.

CURRENT RESUME:
"""
${params.content.slice(0, MAX_CONTENT_CHARS)}
"""`;
}

function tidy(value: string): string {
  return value.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
}

function dedupe(list: string[], limit = 40): string[] {
  const seen = new Map<string, string>();
  for (const item of list) {
    const value = item.trim();
    if (!value) continue;
    const key = value.toLowerCase();
    if (!seen.has(key)) seen.set(key, value);
  }
  return Array.from(seen.values()).slice(0, limit);
}

export type OptimizedVariant = {
  label: string;
  content: string;
  changes: string[];
  keywordsAdded: string[];
  weakWordsRemoved: string[];
  notes: string;
};

/** Drops empty/echoed variants and normalises every list. */
function normalizeVariants(
  variants: OptimizationVariant[],
  original: string,
  wanted: number,
): OptimizedVariant[] {
  const cleaned = variants
    .map((variant, index) => ({
      label: variant.label.trim() || `Version ${index + 1}`,
      content: tidy(variant.content),
      changes: dedupe(variant.changes, 20),
      keywordsAdded: dedupe(variant.keywords_added, 40),
      weakWordsRemoved: dedupe(variant.weak_words_removed, 40),
      notes: variant.notes.trim(),
    }))
    // A variant shorter than half the source is a fragment, not a rewrite.
    .filter((variant) => variant.content.length >= Math.min(200, original.length * 0.5));

  if (cleaned.length === 0) {
    throw new AiProviderError({
      message: aiFailureMessage("invalid_output"),
      kind: "invalid_output",
      status: 502,
      providerId: "lovable",
    });
  }

  return cleaned.slice(0, wanted);
}

/**
 * Runs one optimizer action against resume content, with retries and a
 * deterministic fallback so the user always gets a usable revision.
 */
export async function optimizeResumeContent(params: {
  action: OptimizerActionId;
  content: string;
  jobTitle?: string;
  keywords?: string[];
  variants?: number;
  instructions?: string;
  provider?: string;
  model?: string;
}): Promise<{ variants: OptimizedVariant[]; model: string; providerId: AiProviderId }> {
  const provider = resolveAiProvider(params.provider);
  const keywords = params.keywords ?? [];
  const wanted = Math.max(1, Math.min(3, params.variants ?? 1));
  const metrics = computeOptimizationMetrics(params.content, keywords);

  const prompt = buildPrompt({
    action: params.action,
    content: params.content,
    jobTitle: params.jobTitle ?? "",
    keywords,
    missingKeywords: metrics.missingKeywords,
    weakPhrases: metrics.weakPhrases,
    variants: wanted,
    instructions: params.instructions ?? "",
  });

  let lastError: AiProviderError | undefined;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      const { output, model, providerId } = await provider.generateStructured({
        system: SYSTEM_PROMPT,
        prompt,
        schema: optimizationResultSchema,
        ...(params.model ? { model: params.model } : {}),
      });
      return {
        variants: normalizeVariants(output.variants, params.content, wanted),
        model,
        providerId,
      };
    } catch (error) {
      if (!(error instanceof AiProviderError)) throw error;
      lastError = error;
      if (!canRetry(error.kind)) break;
      if (attempt < MAX_ATTEMPTS - 1) await delay(BACKOFF_MS[attempt] ?? 2000);
    }
  }

  const kind = lastError?.kind ?? "unavailable";

  // Output/availability failures degrade to a mechanical rewrite; credential and
  // billing failures must surface so the user can act on them.
  if (kind === "invalid_output" || kind === "unavailable") {
    console.error(`[optimizer:${provider.id}] falling back to heuristic rewrite`, { kind });
    const heuristic = applyHeuristicRewrite(params.content, params.action);
    return {
      variants: [
        {
          label: "Mechanical cleanup",
          content: heuristic.content,
          changes: heuristic.changes,
          keywordsAdded: [],
          weakWordsRemoved: heuristic.weakWordsRemoved,
          notes:
            "Generated without the AI provider, so only mechanical fixes were applied. Re-run this action for a full rewrite.",
        },
      ],
      model: HEURISTIC_MODEL,
      providerId: provider.id,
    };
  }

  throw new OptimizerError(lastError?.message ?? aiFailureMessage(kind), lastError?.status ?? 503);
}
