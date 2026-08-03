import { generateText, Output } from "ai";

import { analysisResultSchema, type AnalysisResult } from "@/lib/schemas";
import { ANALYSIS_MODEL, createLovableAiGatewayProvider } from "./gateway.server";

const SYSTEM_PROMPT = `You are an experienced technical recruiter and ATS (applicant tracking system) specialist.
You compare a candidate resume against a specific job description and produce a rigorous, honest evaluation.

Rules:
- Scores are integers 0-100. Be discriminating: a weak match must score low.
- ats_score is an overall weighted judgement, not a plain average, weighting keyword and skills alignment most heavily.
- matched_keywords: important terms from the job description that genuinely appear in the resume.
- missing_keywords: important terms from the job description absent from the resume. Prefer concrete skills, tools, certifications and domain terms over generic filler.
- suggestions: specific, actionable resume edits. Reference the actual gap. No generic advice like "tailor your resume".
- summary: 2-3 sentences, plain language, addressed to the candidate.
- Never invent experience the resume does not contain.`;

export class AiAnalysisError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "AiAnalysisError";
    this.status = status;
  }
}

function buildPrompt(resumeText: string, jobTitle: string, jobDescription: string) {
  return `JOB TITLE: ${jobTitle}

JOB DESCRIPTION:
"""
${jobDescription.slice(0, 20000)}
"""

CANDIDATE RESUME:
"""
${resumeText.slice(0, 40000)}
"""

Evaluate how well this resume matches this job description.`;
}

function normalize(result: AnalysisResult): AnalysisResult {
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const dedupe = (list: string[]) =>
    Array.from(new Set(list.map((item) => item.trim()).filter(Boolean))).slice(0, 40);

  return {
    ...result,
    ats_score: clamp(result.ats_score),
    keyword_score: clamp(result.keyword_score),
    skills_score: clamp(result.skills_score),
    experience_score: clamp(result.experience_score),
    education_score: clamp(result.education_score),
    matched_keywords: dedupe(result.matched_keywords),
    missing_keywords: dedupe(result.missing_keywords),
    suggestions: result.suggestions.slice(0, 10),
    summary: result.summary.trim(),
  };
}

export async function analyzeResumeAgainstJob(params: {
  apiKey: string;
  resumeText: string;
  jobTitle: string;
  jobDescription: string;
  model?: string;
}): Promise<{ result: AnalysisResult; model: string }> {
  const gateway = createLovableAiGatewayProvider(params.apiKey);
  const modelId = params.model ?? ANALYSIS_MODEL;
  const prompt = buildPrompt(params.resumeText, params.jobTitle, params.jobDescription);

  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const { output } = await generateText({
        model: gateway(modelId),
        system: SYSTEM_PROMPT,
        prompt,
        output: Output.object({ schema: analysisResultSchema }),
      });
      return { result: normalize(output), model: modelId };
    } catch (error) {
      lastError = error;
      const status = extractStatus(error);
      // Rate limit / billing errors are terminal - do not burn a retry.
      if (status === 429 || status === 402) break;
    }
  }

  const status = extractStatus(lastError);
  if (status === 429) {
    throw new AiAnalysisError("The AI service is busy right now. Please try again in a moment.", 429);
  }
  if (status === 402) {
    throw new AiAnalysisError(
      "AI credits are exhausted for this workspace. Add credits to continue running analyses.",
      402,
    );
  }
  console.error("[ai] analysis failed", lastError);
  throw new AiAnalysisError("The AI could not complete this analysis. Please try again.", 500);
}

function extractStatus(error: unknown): number | undefined {
  if (error && typeof error === "object") {
    const candidate = error as { statusCode?: unknown; status?: unknown };
    if (typeof candidate.statusCode === "number") return candidate.statusCode;
    if (typeof candidate.status === "number") return candidate.status;
  }
  return undefined;
}
