import type { JobRecord, JobVersionRecord } from "@/lib/dto";
import { num, str, type Db, type Row } from "@/lib/repositories/base.server";
import { mapJob } from "@/lib/repositories/job.repository.server";

const COLUMNS = "id, job_description_id, version, change_note, snapshot, created_at";

function mapVersion(row: Row): JobVersionRecord {
  const snapshot = (row["snapshot"] ?? {}) as Row;
  return {
    id: str(row, "id"),
    jobDescriptionId: str(row, "job_description_id"),
    version: num(row, "version", 1),
    changeNote: str(row, "change_note"),
    createdAt: str(row, "created_at"),
    snapshot: mapJob(snapshot),
  };
}

export const jobVersionRepository = {
  async listByJob(db: Db, userId: string, jobId: string): Promise<JobVersionRecord[]> {
    const { data, error } = await db
      .from("job_description_versions")
      .select(COLUMNS)
      .eq("user_id", userId)
      .eq("job_description_id", jobId)
      .order("version", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => mapVersion(row as Row));
  },

  async findById(db: Db, userId: string, versionId: string): Promise<JobVersionRecord | null> {
    const { data, error } = await db
      .from("job_description_versions")
      .select(COLUMNS)
      .eq("user_id", userId)
      .eq("id", versionId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapVersion(data as Row) : null;
  },

  /** Writes an immutable snapshot. Camel-cased snapshot keys mirror `JobRecord`. */
  async create(
    db: Db,
    userId: string,
    input: { job: JobRecord; changeNote: string },
  ): Promise<void> {
    const { job, changeNote } = input;
    const { error } = await db.from("job_description_versions").insert({
      user_id: userId,
      job_description_id: job.id,
      version: job.version,
      change_note: changeNote,
      snapshot: {
        id: job.id,
        title: job.title,
        company: job.company,
        description: job.description,
        location: job.location,
        employment_type: job.employmentType,
        experience_level: job.experienceLevel,
        min_experience_years: job.minExperienceYears,
        education: job.education,
        salary_min: job.salaryMin,
        salary_max: job.salaryMax,
        salary_currency: job.salaryCurrency,
        salary_period: job.salaryPeriod,
        required_skills: job.requiredSkills,
        preferred_skills: job.preferredSkills,
        responsibilities: job.responsibilities,
        keywords: job.keywords,
        ai_summary: job.aiSummary,
        is_favorite: job.isFavorite,
        is_archived: job.isArchived,
        source: job.source,
        source_url: job.sourceUrl,
        external_id: job.externalId,
        version: job.version,
        created_at: job.createdAt,
        updated_at: job.updatedAt,
      },
    });
    if (error) throw new Error(error.message);
  },
};
