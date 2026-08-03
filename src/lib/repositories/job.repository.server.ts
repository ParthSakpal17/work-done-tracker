import type { JobRecord } from "@/lib/dto";
import { nullableStr, str, type Db, type Row } from "@/lib/repositories/base.server";

const COLUMNS = "id, title, company, description, created_at";

function mapJob(row: Row): JobRecord {
  return {
    id: str(row, "id"),
    title: str(row, "title"),
    company: nullableStr(row, "company") ?? "",
    description: str(row, "description"),
    createdAt: str(row, "created_at"),
  };
}

export const jobRepository = {
  async listByUser(db: Db, userId: string): Promise<JobRecord[]> {
    const { data, error } = await db
      .from("job_descriptions")
      .select(COLUMNS)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => mapJob(row as Row));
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

  async create(
    db: Db,
    userId: string,
    input: { title: string; company: string | null; description: string },
  ): Promise<JobRecord> {
    const { data, error } = await db
      .from("job_descriptions")
      .insert({
        user_id: userId,
        title: input.title,
        company: input.company,
        description: input.description,
      })
      .select(COLUMNS)
      .single();
    if (error || !data) throw new Error(error?.message ?? "Could not save job description");
    return mapJob(data as Row);
  },

  async update(
    db: Db,
    userId: string,
    id: string,
    input: { title: string; company: string | null; description: string },
  ): Promise<void> {
    const { error } = await db
      .from("job_descriptions")
      .update({ title: input.title, company: input.company, description: input.description })
      .eq("id", id)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
  },

  async remove(db: Db, userId: string, id: string): Promise<void> {
    const { error } = await db.from("job_descriptions").delete().eq("id", id).eq("user_id", userId);
    if (error) throw new Error(error.message);
  },
};
