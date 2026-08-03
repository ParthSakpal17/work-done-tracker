import { getAiConfig } from "@/config/server.config";
import type { JobRecord, JobVersionRecord, Paginated } from "@/lib/dto";
import { extractKeywords } from "@/lib/jobs/keywords";
import { sanitizeRichText } from "@/lib/jobs/rich-text";
import type { Db } from "@/lib/repositories/base.server";
import {
  jobRepository,
  type JobPersistence,
} from "@/lib/repositories/job.repository.server";
import { jobVersionRepository } from "@/lib/repositories/job-version.repository.server";
import {
  jobListQuerySchema,
  type JobDescriptionInput,
  type JobInsights,
  type JobListQuery,
  type UpdateJobDescriptionInput,
} from "@/lib/schemas";

function notFound(): never {
  throw new Error("Job description not found");
}

/** Maps the validated domain input onto the persistence shape. */
function toPersistence(input: JobDescriptionInput, keywords: string[]): JobPersistence {
  const description = sanitizeRichText(input.description);
  return {
    title: input.title,
    company: input.company ? input.company : null,
    description,
    location: input.location ? input.location : null,
    employment_type: input.employmentType,
    experience_level: input.experienceLevel,
    min_experience_years: input.minExperienceYears,
    education: input.education ? input.education : null,
    salary_min: input.salaryMin,
    salary_max: input.salaryMax,
    salary_currency: input.salaryCurrency,
    salary_period: input.salaryPeriod,
    required_skills: input.requiredSkills,
    preferred_skills: input.preferredSkills,
    responsibilities: input.responsibilities,
    keywords,
    ai_summary: "",
    source: input.source,
    source_url: input.sourceUrl,
    external_id: input.externalId,
  };
}

export const jobService = {
  async list(db: Db, userId: string, rawQuery: Partial<JobListQuery> = {}): Promise<Paginated<JobRecord>> {
    const query = jobListQuerySchema.parse(rawQuery);
    const { items, total } = await jobRepository.listByUser(db, userId, query);
    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      pageCount: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  },

  async get(db: Db, userId: string, id: string): Promise<JobRecord> {
    const job = await jobRepository.findById(db, userId, id);
    return job ?? notFound();
  },

  /** Creates a job and seeds version 1 of its history. */
  async create(db: Db, userId: string, input: JobDescriptionInput): Promise<JobRecord> {
    const keywords = extractKeywords(input.description);
    const job = await jobRepository.create(db, userId, toPersistence(input, keywords));
    await jobVersionRepository.create(db, userId, { job, changeNote: "Created" });
    return job;
  },

  /** Updates a job, bumps its version and snapshots the new state. */
  async update(db: Db, userId: string, input: UpdateJobDescriptionInput): Promise<JobRecord> {
    const { id, changeNote, ...rest } = input;
    const current = await jobRepository.findById(db, userId, id);
    if (!current) notFound();

    const keywords = extractKeywords(rest.description);
    const updated = await jobRepository.update(db, userId, id, {
      ...toPersistence(rest, keywords),
      // AI summary belongs to the description it was generated from.
      ai_summary: rest.description === current.description ? current.aiSummary : "",
      version: current.version + 1,
    });
    await jobVersionRepository.create(db, userId, {
      job: updated,
      changeNote: changeNote || "Updated",
    });
    return updated;
  },

  remove(db: Db, userId: string, id: string): Promise<void> {
    return jobRepository.remove(db, userId, id);
  },

  async setFavorite(db: Db, userId: string, id: string, value: boolean): Promise<JobRecord> {
    return jobRepository.update(db, userId, id, { is_favorite: value });
  },

  async setArchived(db: Db, userId: string, id: string, value: boolean): Promise<JobRecord> {
    return jobRepository.update(db, userId, id, { is_archived: value });
  },

  /** Copies a job (and starts its history fresh) without touching the original. */
  async duplicate(db: Db, userId: string, id: string): Promise<JobRecord> {
    const source = await jobRepository.findById(db, userId, id);
    if (!source) notFound();

    const copy = await jobRepository.create(db, userId, {
      title: `${source.title} (copy)`.slice(0, 160),
      company: source.company || null,
      description: source.description,
      location: source.location || null,
      employment_type: source.employmentType,
      experience_level: source.experienceLevel,
      min_experience_years: source.minExperienceYears,
      education: source.education || null,
      salary_min: source.salaryMin,
      salary_max: source.salaryMax,
      salary_currency: source.salaryCurrency,
      salary_period: source.salaryPeriod,
      required_skills: source.requiredSkills,
      preferred_skills: source.preferredSkills,
      responsibilities: source.responsibilities,
      keywords: source.keywords,
      ai_summary: source.aiSummary,
      source: source.source,
      source_url: source.sourceUrl,
      external_id: null,
    });
    await jobVersionRepository.create(db, userId, {
      job: copy,
      changeNote: `Duplicated from “${source.title}”`,
    });
    return copy;
  },

  versions(db: Db, userId: string, jobId: string): Promise<JobVersionRecord[]> {
    return jobVersionRepository.listByJob(db, userId, jobId);
  },

  /** Restores a snapshot as a new version — history is never rewritten. */
  async restoreVersion(db: Db, userId: string, id: string, versionId: string): Promise<JobRecord> {
    const [current, version] = await Promise.all([
      jobRepository.findById(db, userId, id),
      jobVersionRepository.findById(db, userId, versionId),
    ]);
    if (!current) notFound();
    if (!version || version.jobDescriptionId !== id) {
      throw new Error("That version no longer exists");
    }

    const snapshot = version.snapshot;
    const restored = await jobRepository.update(db, userId, id, {
      title: snapshot.title,
      company: snapshot.company || null,
      description: snapshot.description,
      location: snapshot.location || null,
      employment_type: snapshot.employmentType,
      experience_level: snapshot.experienceLevel,
      min_experience_years: snapshot.minExperienceYears,
      education: snapshot.education || null,
      salary_min: snapshot.salaryMin,
      salary_max: snapshot.salaryMax,
      salary_currency: snapshot.salaryCurrency,
      salary_period: snapshot.salaryPeriod,
      required_skills: snapshot.requiredSkills,
      preferred_skills: snapshot.preferredSkills,
      responsibilities: snapshot.responsibilities,
      keywords: snapshot.keywords,
      ai_summary: snapshot.aiSummary,
      version: current.version + 1,
    });
    await jobVersionRepository.create(db, userId, {
      job: restored,
      changeNote: `Restored version ${version.version}`,
    });
    return restored;
  },

  /** AI enrichment for an unsaved draft — no persistence. */
  async analyzeDraft(title: string, description: string): Promise<JobInsights> {
    const { extractJobInsights } = await import("@/lib/ai/job-insights.server");
    const { apiKey, model } = getAiConfig();
    const { insights } = await extractJobInsights({
      apiKey,
      title,
      description,
      ...(model ? { model } : {}),
    });
    return insights;
  },

  /** AI enrichment for a saved job — persists summary, keywords and skills. */
  async enrich(db: Db, userId: string, id: string): Promise<JobRecord> {
    const job = await jobRepository.findById(db, userId, id);
    if (!job) notFound();

    const insights = await this.analyzeDraft(job.title, job.description);
    const updated = await jobRepository.update(db, userId, id, {
      ai_summary: insights.summary,
      keywords: insights.keywords,
      required_skills:
        insights.required_skills.length > 0 ? insights.required_skills : job.requiredSkills,
      preferred_skills:
        insights.preferred_skills.length > 0 ? insights.preferred_skills : job.preferredSkills,
      responsibilities:
        insights.responsibilities.length > 0 ? insights.responsibilities : job.responsibilities,
      education: insights.education || job.education || null,
      min_experience_years: insights.min_experience_years ?? job.minExperienceYears,
      version: job.version + 1,
    });
    await jobVersionRepository.create(db, userId, {
      job: updated,
      changeNote: "AI summary and keywords",
    });
    return updated;
  },
};
