import { AiProviderError, aiFailureMessage, isRetryable } from "@/lib/ai/provider";
import { resolveAiProvider } from "@/lib/ai/registry.server";
import { dedupeKeywords, extractKeywords } from "@/lib/jobs/keywords";
import { htmlToPlainText } from "@/lib/jobs/rich-text";
import { jobInsightsSchema, type JobInsights } from "@/lib/schemas";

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
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "JobInsightsError";
    this.status = status;
  }
}

function normalise(insights: JobInsights, fallbackText: string): JobInsights {
  return {
    summary: insights.summary.trim(),
    keywords: dedupeKeywords([...insights.keywords, ...extractKeywords(fallbackText, 20)], 40),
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

/** Structures a job posting: summary, keywords, skills, responsibilities. */
export async function extractJobInsights(params: {
  title: string;
  description: string;
  provider?: string;
  model?: string;
}): Promise<{ insights: JobInsights; model: string }> {
  const provider = resolveAiProvider(params.provider);
  const text = htmlToPlainText(params.description).slice(0, 20000);

  let lastError: AiProviderError | undefined;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const { output, model } = await provider.generateStructured({
        system: SYSTEM_PROMPT,
        prompt: `JOB TITLE: ${params.title}\n\nJOB POSTING:\n"""\n${text}\n"""\n\nStructure this posting.`,
        schema: jobInsightsSchema,
        ...(params.model ? { model: params.model } : {}),
      });
      return { insights: normalise(output, text), model };
    } catch (error) {
      if (!(error instanceof AiProviderError)) throw error;
      lastError = error;
      if (!isRetryable(error.kind)) break;
    }
  }

  throw new JobInsightsError(
    lastError?.message ?? aiFailureMessage("unavailable"),
    lastError?.status ?? 503,
  );
}
