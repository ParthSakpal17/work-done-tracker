import type { AnalysisRecord } from "@/lib/analyses.functions";
import { suggestionSchema, type Suggestion } from "@/lib/schemas";

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function toSuggestions(value: unknown): Suggestion[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = suggestionSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

export function mapAnalysisRow(row: Record<string, unknown>): AnalysisRecord {
  return {
    id: row["id"] as string,
    resumeId: (row["resume_id"] as string | null) ?? null,
    jobDescriptionId: (row["job_description_id"] as string | null) ?? null,
    resumeName: (row["resume_name"] as string) ?? "",
    jobTitle: (row["job_title"] as string) ?? "",
    atsScore: Number(row["ats_score"] ?? 0),
    keywordScore: Number(row["keyword_score"] ?? 0),
    skillsScore: Number(row["skills_score"] ?? 0),
    experienceScore: Number(row["experience_score"] ?? 0),
    educationScore: Number(row["education_score"] ?? 0),
    matchedKeywords: toStringArray(row["matched_keywords"]),
    missingKeywords: toStringArray(row["missing_keywords"]),
    suggestions: toSuggestions(row["suggestions"]),
    summary: (row["summary"] as string) ?? "",
    model: (row["model"] as string) ?? "",
    createdAt: row["created_at"] as string,
  };
}
