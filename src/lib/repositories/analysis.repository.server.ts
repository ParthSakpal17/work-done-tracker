import type { AnalysisRecord, Paginated } from "@/lib/dto";
import { num, nullableStr, str, strArray, type Db, type Row } from "@/lib/repositories/base.server";
import {
  suggestionSchema,
  weakSectionSchema,
  type AnalysisListQuery,
  type AnalysisResult,
  type Suggestion,
  type WeakSection,
} from "@/lib/schemas";

function toSuggestions(value: unknown): Suggestion[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = suggestionSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

function toWeakSections(value: unknown): WeakSection[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = weakSectionSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Columns added after launch may be null on historic rows; default them to 0. */
function optionalNum(row: Row, key: string): number {
  const value = row[key];
  return typeof value === "number" ? value : 0;
}

export function mapAnalysisRow(row: Row): AnalysisRecord {
  return {
    id: str(row, "id"),
    resumeId: nullableStr(row, "resume_id"),
    jobDescriptionId: nullableStr(row, "job_description_id"),
    resumeName: str(row, "resume_name"),
    jobTitle: str(row, "job_title"),
    atsScore: num(row, "ats_score"),
    keywordScore: num(row, "keyword_score"),
    skillsScore: num(row, "skills_score"),
    experienceScore: num(row, "experience_score"),
    educationScore: num(row, "education_score"),
    projectScore: optionalNum(row, "project_score"),
    grammarScore: optionalNum(row, "grammar_score"),
    formattingScore: optionalNum(row, "formatting_score"),
    readabilityScore: optionalNum(row, "readability_score"),
    actionVerbScore: optionalNum(row, "action_verb_score"),
    matchedKeywords: strArray(row["matched_keywords"]),
    missingKeywords: strArray(row["missing_keywords"]),
    missingSkills: strArray(row["missing_skills"]),
    strengths: strArray(row["strengths"]),
    weaknesses: strArray(row["weaknesses"]),
    weakSections: toWeakSections(row["weak_sections"]),
    suggestions: toSuggestions(row["suggestions"]),
    priorityImprovements: toSuggestions(row["priority_improvements"]),
    summary: str(row, "summary"),
    model: str(row, "model"),
    provider: nullableStr(row, "provider") ?? "",
    isFavorite: row["is_favorite"] === true,
    createdAt: str(row, "created_at"),
  };
}

export const analysisRepository = {
  async listByUser(db: Db, userId: string, limit = 200): Promise<AnalysisRecord[]> {
    const { data, error } = await db
      .from("analyses")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => mapAnalysisRow(row as Row));
  },


  /** Paginated, filtered history page. Ordering and filtering stay in SQL. */
  async listPage(
    db: Db,
    userId: string,
    query: AnalysisListQuery & { fromIso: string | null; toIso: string | null },
  ): Promise<Paginated<AnalysisRecord>> {
    let builder = db
      .from("analyses")
      .select("*", { count: "exact" })
      .eq("user_id", userId);

    if (query.search) {
      const needle = query.search.replace(/[%,]/g, " ");
      builder = builder.or(`job_title.ilike.%${needle}%,resume_name.ilike.%${needle}%`);
    }
    if (query.resumeId) builder = builder.eq("resume_id", query.resumeId);
    if (query.jobDescriptionId) builder = builder.eq("job_description_id", query.jobDescriptionId);
    if (query.favoritesOnly) builder = builder.eq("is_favorite", true);
    if (query.fromIso) builder = builder.gte("created_at", query.fromIso);
    if (query.toIso) builder = builder.lte("created_at", query.toIso);

    switch (query.sort) {
      case "oldest":
        builder = builder.order("created_at", { ascending: true });
        break;
      case "score_desc":
        builder = builder.order("ats_score", { ascending: false });
        break;
      case "score_asc":
        builder = builder.order("ats_score", { ascending: true });
        break;
      default:
        builder = builder.order("created_at", { ascending: false });
    }

    const offset = (query.page - 1) * query.pageSize;
    const { data, error, count } = await builder.range(offset, offset + query.pageSize - 1);
    if (error) throw new Error(error.message);

    const total = count ?? 0;
    return {
      items: (data ?? []).map((row) => mapAnalysisRow(row as Row)),
      total,
      page: query.page,
      pageSize: query.pageSize,
      pageCount: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  },

  async listByIds(db: Db, userId: string, ids: string[]): Promise<AnalysisRecord[]> {
    if (ids.length === 0) return [];
    const { data, error } = await db
      .from("analyses")
      .select("*")
      .eq("user_id", userId)
      .in("id", ids)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => mapAnalysisRow(row as Row));
  },

  async setFavorite(
    db: Db,
    userId: string,
    id: string,
    isFavorite: boolean,
  ): Promise<AnalysisRecord> {
    const { data, error } = await db
      .from("analyses")
      .update({ is_favorite: isFavorite })
      .eq("id", id)
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Analysis not found");
    return mapAnalysisRow(data as Row);
  },

  /** Copies a stored run without spending an AI call. */
  async duplicate(db: Db, userId: string, id: string): Promise<AnalysisRecord> {
    const { data: source, error: readError } = await db
      .from("analyses")
      .select("*")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (readError) throw new Error(readError.message);
    if (!source) throw new Error("Analysis not found");

    const row = { ...(source as Row) };
    delete row["id"];
    delete row["created_at"];
    row["is_favorite"] = false;

    const { data, error } = await db.from("analyses").insert(row).select("*").single();
    if (error || !data) throw new Error(error?.message ?? "Could not duplicate the analysis");
    return mapAnalysisRow(data as Row);
  },

  async removeMany(db: Db, userId: string, ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const { error } = await db.from("analyses").delete().eq("user_id", userId).in("id", ids);
    if (error) throw new Error(error.message);
  },

  async findById(db: Db, userId: string, id: string): Promise<AnalysisRecord | null> {
    const { data, error } = await db
      .from("analyses")
      .select("*")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapAnalysisRow(data as Row) : null;
  },

  /**
   * Every analysis that targets the same job (or, failing that, the same resume)
   * so the report can render a timeline and compare against the previous run.
   */
  async listRelated(
    db: Db,
    userId: string,
    filter: { resumeId: string | null; jobDescriptionId: string | null },
    limit = 30,
  ): Promise<AnalysisRecord[]> {
    let query = db.from("analyses").select("*").eq("user_id", userId);
    if (filter.jobDescriptionId) query = query.eq("job_description_id", filter.jobDescriptionId);
    else if (filter.resumeId) query = query.eq("resume_id", filter.resumeId);
    else return [];

    const { data, error } = await query.order("created_at", { ascending: true }).limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => mapAnalysisRow(row as Row));
  },

  async create(
    db: Db,
    userId: string,
    input: {
      resumeId: string;
      jobDescriptionId: string;
      resumeName: string;
      jobTitle: string;
      model: string;
      provider: string;
      result: AnalysisResult;
    },
  ): Promise<AnalysisRecord> {
    const { result } = input;
    const { data, error } = await db
      .from("analyses")
      .insert({
        user_id: userId,
        resume_id: input.resumeId,
        job_description_id: input.jobDescriptionId,
        resume_name: input.resumeName,
        job_title: input.jobTitle,
        ats_score: result.ats_score,
        keyword_score: result.keyword_score,
        skills_score: result.skills_score,
        experience_score: result.experience_score,
        education_score: result.education_score,
        project_score: result.project_score,
        grammar_score: result.grammar_score,
        formatting_score: result.formatting_score,
        readability_score: result.readability_score,
        action_verb_score: result.action_verb_score,
        matched_keywords: result.matched_keywords,
        missing_keywords: result.missing_keywords,
        missing_skills: result.missing_skills,
        strengths: result.strengths,
        weaknesses: result.weaknesses,
        weak_sections: result.weak_sections,
        suggestions: result.suggestions,
        priority_improvements: result.priority_improvements,
        summary: result.summary,
        model: input.model,
        provider: input.provider,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Could not save the analysis");
    return mapAnalysisRow(data as Row);
  },


  async remove(db: Db, userId: string, id: string): Promise<void> {
    const { error } = await db.from("analyses").delete().eq("id", id).eq("user_id", userId);
    if (error) throw new Error(error.message);
  },
};
