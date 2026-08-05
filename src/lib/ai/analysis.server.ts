import {
  AiProviderError,
  aiFailureMessage,
  isRetryable,
  type AiFailureKind,
  type AiProviderId,
} from "@/lib/ai/provider";
import { resolveAiProvider } from "@/lib/ai/registry.server";
import { buildHeuristicAnalysis } from "@/lib/analysis/fallback";
import {
  blendScore,
  computeAtsScore,
  computeResumeMetrics,
  type ResumeMetrics,
} from "@/lib/analysis/metrics";
import { analysisResultSchema, type AnalysisResult, type Suggestion } from "@/lib/schemas";

/** Retry budget for one analysis run, with backoff between attempts. */
const MAX_ATTEMPTS = 3;
const BACKOFF_MS = [400, 1200];
/** Model label recorded when the deterministic fallback produced the report. */
const HEURISTIC_MODEL = "heuristic-fallback";

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Transient failures worth another attempt — rate limits included. */
function canRetry(kind: AiFailureKind): boolean {
  return isRetryable(kind) || kind === "rate_limited";
}



const SYSTEM_PROMPT = `You are an experienced technical recruiter and ATS (applicant tracking system) specialist.
You compare a candidate resume against a specific job description and produce a rigorous, honest evaluation.

Scoring rules (all scores are integers 0-100, be discriminating — a weak match must score low):
- keyword_score: coverage of the job's ATS-relevant terms.
- skills_score: overlap of required and preferred skills.
- experience_score: seniority, years and domain relevance.
- education_score: match against stated education requirements.
- project_score: relevance and depth of projects/portfolio evidence.
- grammar_score: spelling, grammar and punctuation quality.
- formatting_score: ATS-parsable structure, sections, consistency.
- readability_score: clarity and scannability for a human reviewer.
- action_verb_score: strong, quantified, achievement-led bullet writing.
- ats_score: overall weighted judgement, not a plain average, weighting keywords, skills and experience most heavily.

Content rules:
- matched_keywords: important job-description terms that genuinely appear in the resume.
- missing_keywords: important job-description terms absent from the resume. Concrete skills, tools, certifications, domain terms — no filler.
- missing_skills: named skills the job requires that the resume does not evidence.
- strengths / weaknesses: short, specific phrases about THIS pairing.
- weak_sections: resume sections that undermine the application, each with the concrete issue and a severity of high, medium or low.
- suggestions: specific, actionable resume edits referencing the actual gap. Never generic advice like "tailor your resume".
- priority_improvements: the highest-leverage changes first, ordered most to least impactful, each with a priority of high, medium or low.
- summary: 2-3 sentences in plain language, addressed to the candidate.
- Never invent experience the resume does not contain. Return at most 40 items in any list.`;

export class AiAnalysisError extends Error {
  readonly status: number;
  readonly providerId: AiProviderId;

  constructor(message: string, status: number, providerId: AiProviderId) {
    super(message);
    this.name = "AiAnalysisError";
    this.status = status;
    this.providerId = providerId;
  }
}

function buildPrompt(params: {
  resumeText: string;
  jobTitle: string;
  jobDescription: string;
  metrics: ResumeMetrics;
}) {
  const { metrics } = params;
  return `JOB TITLE: ${params.jobTitle}

JOB DESCRIPTION:
"""
${params.jobDescription.slice(0, 20000)}
"""

CANDIDATE RESUME:
"""
${params.resumeText.slice(0, 40000)}
"""

MEASURED RESUME STATISTICS (deterministic, use as evidence — do not contradict them):
- Word count: ${metrics.wordCount}
- Bullet points: ${metrics.bulletCount}
- Bullets containing a number or metric: ${Math.round(metrics.quantifiedBulletRatio * 100)}%
- Sections not detected: ${metrics.missingSections.join(", ") || "none"}
- Weak phrases found: ${metrics.weakPhrases.join(", ") || "none"}

Evaluate how well this resume matches this job description.`;
}

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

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

function trimSuggestions(items: Suggestion[], limit: number): Suggestion[] {
  const order = { high: 0, medium: 1, low: 2 } as const;
  return items
    .filter((item) => item.title.trim().length > 0)
    .map((item) => ({
      title: item.title.trim(),
      detail: item.detail.trim(),
      priority: item.priority,
    }))
    .sort((a, b) => order[a.priority] - order[b.priority])
    .slice(0, limit);
}

/**
 * Reconciles the model output with deterministic measurements and derives the
 * priority list / overall score when the provider under-delivers.
 */
export function normalizeAnalysis(result: AnalysisResult, metrics: ResumeMetrics): AnalysisResult {
  const grammar = blendScore(result.grammar_score, metrics.grammarScore);
  const formatting = blendScore(result.formatting_score, metrics.formattingScore);
  const readability = blendScore(result.readability_score, metrics.readabilityScore);
  const actionVerb = blendScore(result.action_verb_score, metrics.actionVerbScore);

  const keyword = clamp(result.keyword_score);
  const skills = clamp(result.skills_score);
  const experience = clamp(result.experience_score);
  const education = clamp(result.education_score);
  const project = clamp(result.project_score);

  const derivedAts = computeAtsScore({
    keyword,
    skills,
    experience,
    education,
    project,
    grammar,
    formatting,
    readability,
    actionVerb,
  });
  const reportedAts = clamp(result.ats_score);
  // Trust the model unless it strays far from the weighted evidence.
  const ats = Math.abs(reportedAts - derivedAts) > 18 ? derivedAts : reportedAts;

  const suggestions = trimSuggestions(result.suggestions, 12);
  const priority =
    result.priority_improvements.length > 0
      ? trimSuggestions(result.priority_improvements, 6)
      : suggestions.slice(0, 4);

  const weakSections = result.weak_sections
    .filter((item) => item.section.trim().length > 0)
    .map((item) => ({
      section: item.section.trim(),
      issue: item.issue.trim(),
      severity: item.severity,
    }))
    .slice(0, 12);

  const measuredGaps = metrics.missingSections
    .filter(
      (section) => !weakSections.some((item) => item.section.toLowerCase() === section.toLowerCase()),
    )
    .map((section) => ({
      section,
      issue: "This section was not detected, so ATS parsers may skip it entirely.",
      severity: "high" as const,
    }));

  return {
    ats_score: ats,
    keyword_score: keyword,
    skills_score: skills,
    experience_score: experience,
    education_score: education,
    project_score: project,
    grammar_score: grammar,
    formatting_score: formatting,
    readability_score: readability,
    action_verb_score: actionVerb,
    matched_keywords: dedupe(result.matched_keywords),
    missing_keywords: dedupe(result.missing_keywords),
    missing_skills: dedupe(result.missing_skills, 30),
    strengths: dedupe(result.strengths, 12),
    weaknesses: dedupe(result.weaknesses, 12),
    weak_sections: [...weakSections, ...measuredGaps].slice(0, 14),
    suggestions,
    priority_improvements: priority,
    summary: result.summary.trim(),
  };
}

/**
 * Runs one resume-vs-job evaluation through whichever provider is configured.
 * Business logic depends on this function, never on a provider SDK.
 */
export async function analyzeResumeAgainstJob(params: {
  resumeText: string;
  jobTitle: string;
  jobDescription: string;
  provider?: string;
  model?: string;
}): Promise<{ result: AnalysisResult; model: string; providerId: AiProviderId; metrics: ResumeMetrics }> {
  const provider = resolveAiProvider(params.provider);
  const metrics = computeResumeMetrics(params.resumeText);
  const prompt = buildPrompt({ ...params, metrics });

  let lastError: AiProviderError | undefined;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      const { output, model, providerId } = await provider.generateStructured({
        system: SYSTEM_PROMPT,
        prompt,
        schema: analysisResultSchema,
        ...(params.model ? { model: params.model } : {}),
      });
      return { result: normalizeAnalysis(output, metrics), model, providerId, metrics };
    } catch (error) {
      if (!(error instanceof AiProviderError)) throw error;
      lastError = error;
      if (!canRetry(error.kind)) break;
      if (attempt < MAX_ATTEMPTS - 1) await delay(BACKOFF_MS[attempt] ?? 2000);
    }
  }

  const kind = lastError?.kind ?? "unavailable";

  // Last resort: score deterministically so the user still gets a report
  // instead of a dead end. Only for failures where the request itself was fine.
  if (kind === "invalid_output" || kind === "unavailable") {
    console.error(`[ai:${provider.id}] falling back to heuristic analysis`, { kind });
    return {
      result: normalizeAnalysis(
        buildHeuristicAnalysis({
          resumeText: params.resumeText,
          jobTitle: params.jobTitle,
          jobDescription: params.jobDescription,
          metrics,
        }),
        metrics,
      ),
      model: HEURISTIC_MODEL,
      providerId: provider.id,
      metrics,
    };
  }

  throw new AiAnalysisError(
    lastError?.message ?? aiFailureMessage(kind),
    lastError?.status ?? 503,
    provider.id,
  );
}
