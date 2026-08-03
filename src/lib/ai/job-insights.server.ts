import { generateText, Output } from "ai";

import { jobInsightsSchema, type JobInsights } from "@/lib/schemas";
import { htmlToPlainText } from "@/lib/jobs/rich-text";
import { dedupeKeywords, extractKeywords } from "@/lib/jobs/keywords";
import { ANALYSIS_MODEL, createLovableAiGatewayProvider } from "./gateway.server";

const SYSTEM_PROMPT = `You are a technical recruiter who structures raw job postings.

Rules:
- summary: 2-3 sentences describing the role, seniority and the core of what the employer wants.
- keywords: the ATS-relevant terms a candidate's resume should contain. Concrete tools, skills, certifications, domain terms. No filler.
- required_skills: skills the posting states as required or must-have.
- preferred_skills: skills stated as nice-to-have, preferred, bonus or a plus.
- responsibilities: short imperative statements of what the person will do.
- education: the stated education requirement, verbatim-ish and short. Empty string if none stated.
- min_experience_years: the minimum years of experience stated, or null when the posting does not state a number.
- Never invent requirements that are not in the posting.`;

export class JobInsightsError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "JobInsightsError";
    this.status = status;
  }
}

function normalise(insights: JobInsights, fallbackText: string): JobInsights {
  const keywords = dedupeKeywords(
    [...insights.keywords, ...extractKeywords(fallbackText, 20)],
    40,
  );
  return {
    summary: insights.summary.trim(),
    keywords,
    required_skills: dedupeKeywords(insights.required_skills, 30),
    preferred_skills: dedupeKeywords(insights.preferred_skills, 30),
    responsibilities: insights.responsibilities
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 20),
    education: insights.education.trim(),
    min_experience_years: insights.min_experience_years,
  };
}

function extractStatus(error: unknown): number | undefined {
  if (error && typeof error === "object") {
    const candidate = error as { statusCode?: unknown; status?: unknown };
    if (typeof candidate.statusCode === "number") return candidate.statusCode;
    if (typeof candidate.status === "number") return candidate.status;
  }
  return undefined;
}

/** Structures a job posting: summary, keywords, skills, responsibilities. */
export async function extractJobInsights(params: {
  apiKey: string;
  title: string;
  description: string;
  model?: string;
}): Promise<{ insights: JobInsights; model: string }> {
  const gateway = createLovableAiGatewayProvider(params.apiKey);
  const modelId = params.model ?? ANALYSIS_MODEL;
  const text = htmlToPlainText(params.description).slice(0, 20000);

  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const { output } = await generateText({
        model: gateway(modelId),
        system: SYSTEM_PROMPT,
        prompt: `JOB TITLE: ${params.title}\n\nJOB POSTING:\n"""\n${text}\n"""\n\nStructure this posting.`,
        output: Output.object({ schema: jobInsightsSchema }),
      });
      return { insights: normalise(output, text), model: modelId };
    } catch (error) {
      lastError = error;
      const status = extractStatus(error);
      if (status === 429 || status === 402) break;
    }
  }

  const status = extractStatus(lastError);
  if (status === 429) {
    throw new JobInsightsError("The AI service is busy right now. Please try again shortly.", 429);
  }
  if (status === 402) {
    throw new JobInsightsError(
      "AI credits are exhausted for this workspace. Add credits to continue.",
      402,
    );
  }
  console.error("[ai] job insights failed", lastError);
  throw new JobInsightsError("The AI could not structure this posting. Please try again.", 500);
}
