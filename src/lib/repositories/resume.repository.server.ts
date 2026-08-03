import type { ResumeRecord } from "@/lib/dto";
import { num, nullableStr, str, type Db, type Row } from "@/lib/repositories/base.server";

const LIST_COLUMNS = "id, file_name, file_type, file_size, created_at, extracted_text";

function mapResume(row: Row): ResumeRecord {
  const text = nullableStr(row, "extracted_text") ?? "";
  return {
    id: str(row, "id"),
    fileName: str(row, "file_name"),
    fileType: str(row, "file_type"),
    fileSize: num(row, "file_size"),
    createdAt: str(row, "created_at"),
    hasText: text.length > 0,
    charCount: text.length,
  };
}

export const resumeRepository = {
  async listByUser(db: Db, userId: string): Promise<ResumeRecord[]> {
    const { data, error } = await db
      .from("resumes")
      .select(LIST_COLUMNS)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => mapResume(row as Row));
  },

  async findText(db: Db, userId: string, id: string) {
    const { data, error } = await db
      .from("resumes")
      .select("id, file_name, extracted_text")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    const row = data as Row;
    return {
      id: str(row, "id"),
      fileName: str(row, "file_name"),
      text: nullableStr(row, "extracted_text") ?? "",
    };
  },

  async findStoragePath(db: Db, userId: string, id: string): Promise<string | null> {
    const { data, error } = await db
      .from("resumes")
      .select("storage_path")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? nullableStr(data as Row, "storage_path") : null;
  },

  async create(
    db: Db,
    userId: string,
    input: {
      fileName: string;
      storagePath: string;
      fileType: string;
      fileSize: number;
      extractedText: string;
    },
  ): Promise<ResumeRecord> {
    const { data, error } = await db
      .from("resumes")
      .insert({
        user_id: userId,
        file_name: input.fileName,
        storage_path: input.storagePath,
        file_type: input.fileType,
        file_size: input.fileSize,
        extracted_text: input.extractedText,
      })
      .select(LIST_COLUMNS)
      .single();
    if (error || !data) throw new Error(error?.message ?? "Could not save resume");
    return mapResume(data as Row);
  },

  async remove(db: Db, userId: string, id: string): Promise<void> {
    const { error } = await db.from("resumes").delete().eq("id", id).eq("user_id", userId);
    if (error) throw new Error(error.message);
  },
};
