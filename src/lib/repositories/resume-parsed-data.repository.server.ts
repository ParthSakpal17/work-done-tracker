import type { ResumeParsedData } from "@/lib/dto";
import { num, str, type Db, type Row } from "@/lib/repositories/base.server";

const COLUMNS = "resume_id, content, char_count, word_count, parser, updated_at";

function map(row: Row): ResumeParsedData {
  return {
    resumeId: str(row, "resume_id"),
    content: str(row, "content"),
    charCount: num(row, "char_count"),
    wordCount: num(row, "word_count"),
    parser: str(row, "parser"),
    updatedAt: str(row, "updated_at"),
  };
}

/** Parsed resume text — stored apart from the original file record. */
export const resumeParsedDataRepository = {
  async findByResume(db: Db, userId: string, resumeId: string): Promise<ResumeParsedData | null> {
    const { data, error } = await db
      .from("resume_parsed_data")
      .select(COLUMNS)
      .eq("resume_id", resumeId)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? map(data as Row) : null;
  },

  async listByResumes(
    db: Db,
    userId: string,
    resumeIds: string[],
  ): Promise<Map<string, ResumeParsedData>> {
    if (resumeIds.length === 0) return new Map();
    const { data, error } = await db
      .from("resume_parsed_data")
      .select("resume_id, char_count, word_count, parser, updated_at")
      .eq("user_id", userId)
      .in("resume_id", resumeIds);
    if (error) throw new Error(error.message);
    const map_ = new Map<string, ResumeParsedData>();
    for (const row of (data ?? []) as Row[]) {
      map_.set(str(row, "resume_id"), { ...map(row), content: "" });
    }
    return map_;
  },

  async upsert(
    db: Db,
    userId: string,
    input: { resumeId: string; content: string; parser: string },
  ): Promise<ResumeParsedData> {
    const charCount = input.content.length;
    const wordCount = input.content.trim() ? input.content.trim().split(/\s+/).length : 0;
    const { data, error } = await db
      .from("resume_parsed_data")
      .upsert(
        {
          resume_id: input.resumeId,
          user_id: userId,
          content: input.content,
          char_count: charCount,
          word_count: wordCount,
          parser: input.parser,
        },
        { onConflict: "resume_id" },
      )
      .select(COLUMNS)
      .single();
    if (error || !data) throw new Error(error?.message ?? "Could not save parsed resume data");
    return map(data as Row);
  },
};
