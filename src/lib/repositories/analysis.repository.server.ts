import type { AnalysisRecord } from "@/lib/dto";
import { num, nullableStr, str, strArray, type Db, type Row } from "@/lib/repositories/base.server";
import { suggestionSchema, type AnalysisResult, type Suggestion } from "@/lib/schemas";

function toSuggestions(value: unknown): Suggestion[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = suggestionSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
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
    matchedKeywords: strArray(row["matched_keywords"]),
    missingKeywords: strArray(row["missing_keywords"]),
    suggestions: toSuggestions(row["suggestions"]),
    summary: str(row, "summary"),
    model: str(row, "model"),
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

  async create(
    db: Db,
    userId: string,
    input: {
      resumeId: string;
      jobDescriptionId: string;
      resumeName: string;
      jobTitle: string;
      model: string;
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
        matched_keywords: result.matched_keywords,
        missing_keywords: result.missing_keywords,
        suggestions: result.suggestions,
        summary: result.summary,
        model: input.model,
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
