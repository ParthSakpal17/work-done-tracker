import type {
  OptimizationMetrics,
  OptimizationSessionRecord,
  RevisionRecord,
} from "@/lib/dto";
import {
  nullableStr,
  num,
  str,
  strArray,
  type Db,
  type Row,
} from "@/lib/repositories/base.server";
import { emptyOptimizationMetrics } from "@/lib/optimizer/metrics";

const SESSION_COLUMNS =
  "id, resume_id, job_description_id, title, resume_name, job_title, current_revision_id, revision_count, created_at, updated_at";

const REVISION_COLUMNS =
  "id, session_id, version, action, label, variant_label, content, changes, keywords_added, weak_words_removed, notes, metrics, model, provider, parent_revision_id, created_at";

function mapSession(row: Row): OptimizationSessionRecord {
  return {
    id: str(row, "id"),
    resumeId: nullableStr(row, "resume_id"),
    jobDescriptionId: nullableStr(row, "job_description_id"),
    title: str(row, "title"),
    resumeName: str(row, "resume_name"),
    jobTitle: str(row, "job_title"),
    currentRevisionId: nullableStr(row, "current_revision_id"),
    revisionCount: num(row, "revision_count"),
    createdAt: str(row, "created_at"),
    updatedAt: str(row, "updated_at"),
  };
}

function mapMetrics(value: unknown): OptimizationMetrics {
  if (!value || typeof value !== "object") return emptyOptimizationMetrics();
  return { ...emptyOptimizationMetrics(), ...(value as Partial<OptimizationMetrics>) };
}

function mapRevision(row: Row): RevisionRecord {
  return {
    id: str(row, "id"),
    sessionId: str(row, "session_id"),
    version: num(row, "version"),
    action: str(row, "action", "base"),
    label: str(row, "label"),
    variantLabel: str(row, "variant_label"),
    content: str(row, "content"),
    changes: strArray(row["changes"]),
    keywordsAdded: strArray(row["keywords_added"]),
    weakWordsRemoved: strArray(row["weak_words_removed"]),
    notes: str(row, "notes"),
    metrics: mapMetrics(row["metrics"]),
    model: str(row, "model"),
    provider: str(row, "provider"),
    parentRevisionId: nullableStr(row, "parent_revision_id"),
    createdAt: str(row, "created_at"),
  };
}

export type SessionInsert = {
  resumeId: string | null;
  jobDescriptionId: string | null;
  title: string;
  resumeName: string;
  jobTitle: string;
  baseContent: string;
};

export type RevisionInsert = {
  sessionId: string;
  version: number;
  action: string;
  label: string;
  variantLabel: string;
  content: string;
  changes: string[];
  keywordsAdded: string[];
  weakWordsRemoved: string[];
  notes: string;
  metrics: OptimizationMetrics;
  model: string;
  provider: string;
  parentRevisionId: string | null;
};

/** The only module that talks to the optimizer tables. */
export const optimizationRepository = {
  async listSessions(db: Db, userId: string, limit = 60): Promise<OptimizationSessionRecord[]> {
    const { data, error } = await db
      .from("optimization_sessions")
      .select(SESSION_COLUMNS)
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return ((data ?? []) as Row[]).map(mapSession);
  },

  async findSession(db: Db, userId: string, id: string): Promise<OptimizationSessionRecord | null> {
    const { data, error } = await db
      .from("optimization_sessions")
      .select(SESSION_COLUMNS)
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapSession(data as Row) : null;
  },

  async createSession(
    db: Db,
    userId: string,
    input: SessionInsert,
  ): Promise<OptimizationSessionRecord> {
    const { data, error } = await db
      .from("optimization_sessions")
      .insert({
        user_id: userId,
        resume_id: input.resumeId,
        job_description_id: input.jobDescriptionId,
        title: input.title,
        resume_name: input.resumeName,
        job_title: input.jobTitle,
        base_content: input.baseContent,
      })
      .select(SESSION_COLUMNS)
      .single();
    if (error || !data) throw new Error(error?.message ?? "Could not create the optimizer session");
    return mapSession(data as Row);
  },

  async updateSession(
    db: Db,
    userId: string,
    id: string,
    patch: Partial<{ title: string; current_revision_id: string; revision_count: number }>,
  ): Promise<OptimizationSessionRecord> {
    const { data, error } = await db
      .from("optimization_sessions")
      .update(patch)
      .eq("id", id)
      .eq("user_id", userId)
      .select(SESSION_COLUMNS)
      .single();
    if (error || !data) throw new Error(error?.message ?? "Optimizer session not found");
    return mapSession(data as Row);
  },

  async removeSession(db: Db, userId: string, id: string): Promise<void> {
    const { error } = await db
      .from("optimization_sessions")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
  },

  async listRevisions(db: Db, userId: string, sessionId: string): Promise<RevisionRecord[]> {
    const { data, error } = await db
      .from("optimization_revisions")
      .select(REVISION_COLUMNS)
      .eq("user_id", userId)
      .eq("session_id", sessionId)
      .order("version", { ascending: true });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Row[]).map(mapRevision);
  },

  async findRevision(db: Db, userId: string, id: string): Promise<RevisionRecord | null> {
    const { data, error } = await db
      .from("optimization_revisions")
      .select(REVISION_COLUMNS)
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapRevision(data as Row) : null;
  },

  async nextVersion(db: Db, userId: string, sessionId: string): Promise<number> {
    const { data, error } = await db
      .from("optimization_revisions")
      .select("version")
      .eq("user_id", userId)
      .eq("session_id", sessionId)
      .order("version", { ascending: false })
      .limit(1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Row[];
    return rows.length > 0 ? num(rows[0]!, "version") + 1 : 1;
  },

  async createRevisions(
    db: Db,
    userId: string,
    inputs: RevisionInsert[],
  ): Promise<RevisionRecord[]> {
    if (inputs.length === 0) return [];
    const { data, error } = await db
      .from("optimization_revisions")
      .insert(
        inputs.map((input) => ({
          user_id: userId,
          session_id: input.sessionId,
          version: input.version,
          action: input.action,
          label: input.label,
          variant_label: input.variantLabel,
          content: input.content,
          changes: input.changes,
          keywords_added: input.keywordsAdded,
          weak_words_removed: input.weakWordsRemoved,
          notes: input.notes,
          metrics: input.metrics,
          model: input.model,
          provider: input.provider,
          parent_revision_id: input.parentRevisionId,
        })),
      )
      .select(REVISION_COLUMNS);
    if (error || !data) throw new Error(error?.message ?? "Could not save the revision");
    return (data as Row[]).map(mapRevision);
  },

  async removeRevision(db: Db, userId: string, id: string): Promise<void> {
    const { error } = await db
      .from("optimization_revisions")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
  },
};
