import type { JobRecord } from "@/lib/dto";
import { num, nullableStr, str, strArray, type Db, type Row } from "@/lib/repositories/base.server";
import type {
  EmploymentType,
  ExperienceLevel,
  JobListQuery,
  JobSource,
  SalaryPeriod,
} from "@/lib/schemas";

const COLUMNS = `id, title, company, description, location, employment_type, experience_level,
  min_experience_years, education, salary_min, salary_max, salary_currency, salary_period,
  required_skills, preferred_skills, responsibilities, keywords, ai_summary, is_favorite,
  is_archived, source, source_url, external_id, version, created_at, updated_at`;

function nullableNum(row: Row, key: string): number | null {
  const value = row[key];
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function mapJob(row: Row): JobRecord {
  return {
    id: str(row, "id"),
    title: str(row, "title"),
    company: nullableStr(row, "company") ?? "",
    description: str(row, "description"),
    location: nullableStr(row, "location") ?? "",
    employmentType: (str(row, "employment_type", "unspecified") as EmploymentType) ?? "unspecified",
    experienceLevel: (str(row, "experience_level", "unspecified") as ExperienceLevel) ?? "unspecified",
    minExperienceYears: nullableNum(row, "min_experience_years"),
    education: nullableStr(row, "education") ?? "",
    salaryMin: nullableNum(row, "salary_min"),
    salaryMax: nullableNum(row, "salary_max"),
    salaryCurrency: str(row, "salary_currency", "USD"),
    salaryPeriod: (str(row, "salary_period", "year") as SalaryPeriod) ?? "year",
    requiredSkills: strArray(row["required_skills"]),
    preferredSkills: strArray(row["preferred_skills"]),
    responsibilities: strArray(row["responsibilities"]),
    keywords: strArray(row["keywords"]),
    aiSummary: str(row, "ai_summary"),
    isFavorite: row["is_favorite"] === true,
    isArchived: row["is_archived"] === true,
    source: (str(row, "source", "manual") as JobSource) ?? "manual",
    sourceUrl: nullableStr(row, "source_url"),
    externalId: nullableStr(row, "external_id"),
    version: num(row, "version", 1),
    createdAt: str(row, "created_at"),
    updatedAt: str(row, "updated_at"),
  };
}

/** Persistence shape — snake_case columns owned exclusively by this layer. */
export type JobPersistence = {
  title: string;
  company: string | null;
  description: string;
  location: string | null;
  employment_type: string;
  experience_level: string;
  min_experience_years: number | null;
  education: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  salary_period: string;
  required_skills: string[];
  preferred_skills: string[];
  responsibilities: string[];
  keywords: string[];
  ai_summary: string;
  source: string;
  source_url: string | null;
  external_id: string | null;
};

const SORTS: Record<JobListQuery["sort"], { column: string; ascending: boolean }> = {
  newest: { column: "created_at", ascending: false },
  oldest: { column: "created_at", ascending: true },
  title_asc: { column: "title", ascending: true },
  title_desc: { column: "title", ascending: false },
};

export const jobRepository = {
  async listByUser(
    db: Db,
    userId: string,
    query: JobListQuery,
  ): Promise<{ items: JobRecord[]; total: number }> {
    let request = db
      .from("job_descriptions")
      .select(COLUMNS, { count: "exact" })
      .eq("user_id", userId);

    if (query.search) {
      const term = `%${query.search.replace(/[%_]/g, "")}%`;
      request = request.or(
        `title.ilike.${term},company.ilike.${term},location.ilike.${term}`,
      );
    }
    if (query.employmentType !== "all") request = request.eq("employment_type", query.employmentType);
    if (query.experienceLevel !== "all") request = request.eq("experience_level", query.experienceLevel);
    if (query.favoritesOnly) request = request.eq("is_favorite", true);
    if (query.status !== "all") request = request.eq("is_archived", query.status === "archived");

    const sort = SORTS[query.sort];
    const from = (query.page - 1) * query.pageSize;

    const { data, error, count } = await request
      .order(sort.column, { ascending: sort.ascending })
      .range(from, from + query.pageSize - 1);

    if (error) throw new Error(error.message);
    return { items: (data ?? []).map((row) => mapJob(row as Row)), total: count ?? 0 };
  },

  async findById(db: Db, userId: string, id: string): Promise<JobRecord | null> {
    const { data, error } = await db
      .from("job_descriptions")
      .select(COLUMNS)
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapJob(data as Row) : null;
  },

  async create(db: Db, userId: string, values: JobPersistence): Promise<JobRecord> {
    const { data, error } = await db
      .from("job_descriptions")
      .insert({ user_id: userId, ...values })
      .select(COLUMNS)
      .single();
    if (error || !data) throw new Error(error?.message ?? "Could not save job description");
    return mapJob(data as Row);
  },

  async update(
    db: Db,
    userId: string,
    id: string,
    values: Partial<JobPersistence> & { version?: number; is_favorite?: boolean; is_archived?: boolean },
  ): Promise<JobRecord> {
    const { data, error } = await db
      .from("job_descriptions")
      .update(values)
      .eq("id", id)
      .eq("user_id", userId)
      .select(COLUMNS)
      .single();
    if (error || !data) throw new Error(error?.message ?? "Could not update job description");
    return mapJob(data as Row);
  },

  async remove(db: Db, userId: string, id: string): Promise<void> {
    const { error } = await db.from("job_descriptions").delete().eq("id", id).eq("user_id", userId);
    if (error) throw new Error(error.message);
  },
};
