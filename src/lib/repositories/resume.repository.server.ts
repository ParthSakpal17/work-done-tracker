import type { ResumeRecord, ResumeParsedData } from "@/lib/dto";
import { num, nullableStr, str, type Db, type Row } from "@/lib/repositories/base.server";
import type { ResumeListQuery } from "@/lib/schemas";

/**
 * Resume file records. Parsed text lives in its own table and is read through
 * `resumeParsedDataRepository` — never joined into the file record by default.
 */
const LIST_COLUMNS =
  "id, title, file_name, storage_path, file_type, file_size, is_favorite, created_at, updated_at";

const SORT_COLUMNS: Record<ResumeListQuery["sort"], { column: string; ascending: boolean }> = {
  newest: { column: "created_at", ascending: false },
  oldest: { column: "created_at", ascending: true },
  name_asc: { column: "title", ascending: true },
  name_desc: { column: "title", ascending: false },
  size_desc: { column: "file_size", ascending: false },
  size_asc: { column: "file_size", ascending: true },
};

export function mapResume(row: Row, parsed?: ResumeParsedData | null): ResumeRecord {
  return {
    id: str(row, "id"),
    title: str(row, "title"),
    fileName: str(row, "file_name"),
    storagePath: str(row, "storage_path"),
    fileType: str(row, "file_type"),
    fileSize: num(row, "file_size"),
    isFavorite: row["is_favorite"] === true,
    createdAt: str(row, "created_at"),
    updatedAt: str(row, "updated_at"),
    hasText: (parsed?.charCount ?? 0) > 0,
    charCount: parsed?.charCount ?? 0,
    wordCount: parsed?.wordCount ?? 0,
  };
}

export type ResumeInsert = {
  title: string;
  fileName: string;
  storagePath: string;
  fileType: string;
  fileSize: number;
  isFavorite?: boolean;
};

export const resumeRepository = {
  async listByUser(
    db: Db,
    userId: string,
    query: ResumeListQuery,
  ): Promise<{ rows: Row[]; total: number }> {
    const sort = SORT_COLUMNS[query.sort];
    let builder = db
      .from("resumes")
      .select(LIST_COLUMNS, { count: "exact" })
      .eq("user_id", userId);

    if (query.search) {
      const term = `%${query.search.replace(/[%_]/g, "")}%`;
      builder = builder.or(`title.ilike.${term},file_name.ilike.${term}`);
    }
    if (query.fileType !== "all") builder = builder.eq("file_type", query.fileType);
    if (query.favoritesOnly) builder = builder.eq("is_favorite", true);

    const from = (query.page - 1) * query.pageSize;
    const { data, error, count } = await builder
      .order(sort.column, { ascending: sort.ascending })
      .range(from, from + query.pageSize - 1);

    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as Row[], total: count ?? 0 };
  },

  async findById(db: Db, userId: string, id: string): Promise<Row | null> {
    const { data, error } = await db
      .from("resumes")
      .select(LIST_COLUMNS)
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Row | null) ?? null;
  },

  async findStoragePath(db: Db, userId: string, id: string): Promise<string | null> {
    const row = await this.findById(db, userId, id);
    return row ? nullableStr(row, "storage_path") : null;
  },

  async create(db: Db, userId: string, input: ResumeInsert): Promise<Row> {
    const { data, error } = await db
      .from("resumes")
      .insert({
        user_id: userId,
        title: input.title,
        file_name: input.fileName,
        storage_path: input.storagePath,
        file_type: input.fileType,
        file_size: input.fileSize,
        is_favorite: input.isFavorite ?? false,
      })
      .select(LIST_COLUMNS)
      .single();
    if (error || !data) throw new Error(error?.message ?? "Could not save resume");
    return data as Row;
  },

  async update(
    db: Db,
    userId: string,
    id: string,
    patch: Partial<{
      title: string;
      file_name: string;
      storage_path: string;
      file_type: string;
      file_size: number;
      is_favorite: boolean;
    }>,
  ): Promise<Row> {
    const { data, error } = await db
      .from("resumes")
      .update(patch)
      .eq("id", id)
      .eq("user_id", userId)
      .select(LIST_COLUMNS)
      .single();
    if (error || !data) throw new Error(error?.message ?? "Resume not found");
    return data as Row;
  },

  async remove(db: Db, userId: string, id: string): Promise<void> {
    const { error } = await db.from("resumes").delete().eq("id", id).eq("user_id", userId);
    if (error) throw new Error(error.message);
  },
};
