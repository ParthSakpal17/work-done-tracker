import { getServerConfig } from "@/config/server.config";
import type {
  OptimizationDetail,
  OptimizationSessionRecord,
  OptimizeResult,
  RevisionRecord,
} from "@/lib/dto";
import { htmlToPlainText } from "@/lib/jobs/rich-text";
import { OPTIMIZER_ACTIONS_BY_ID, revisionActionLabel } from "@/lib/optimizer/actions";
import { computeOptimizationMetrics } from "@/lib/optimizer/metrics";
import type { Db } from "@/lib/repositories/base.server";
import { jobRepository } from "@/lib/repositories/job.repository.server";
import {
  optimizationRepository,
  type RevisionInsert,
} from "@/lib/repositories/optimization.repository.server";
import { resumeService } from "@/lib/services/resume.service.server";
import { usageService } from "@/lib/services/usage.service.server";
import type {
  CreateOptimizationInput,
  OptimizeInput,
  SaveRevisionInput,
} from "@/lib/schemas";
import type { JobRecord } from "@/lib/dto";

/** Target terms a session scores against: job keywords plus its skill lists. */
function keywordsFor(job: JobRecord | null): string[] {
  if (!job) return [];
  const all = [...job.keywords, ...job.requiredSkills, ...job.preferredSkills];
  const seen = new Map<string, string>();
  for (const term of all) {
    const value = term.trim();
    if (!value) continue;
    const key = value.toLowerCase();
    if (!seen.has(key)) seen.set(key, value);
  }
  return Array.from(seen.values()).slice(0, 80);
}

async function loadJob(db: Db, userId: string, jobId: string | null): Promise<JobRecord | null> {
  if (!jobId) return null;
  return jobRepository.findById(db, userId, jobId).catch(() => null);
}

export const optimizerService = {
  list(db: Db, userId: string): Promise<OptimizationSessionRecord[]> {
    return optimizationRepository.listSessions(db, userId);
  },

  async get(db: Db, userId: string, id: string): Promise<OptimizationSessionRecord> {
    const session = await optimizationRepository.findSession(db, userId, id);
    if (!session) throw new Error("Optimizer session not found");
    return session;
  },

  /** Workspace payload: session, full revision history, job and target keywords. */
  async getDetail(db: Db, userId: string, id: string): Promise<OptimizationDetail> {
    const session = await this.get(db, userId, id);
    const [revisions, job] = await Promise.all([
      optimizationRepository.listRevisions(db, userId, id),
      loadJob(db, userId, session.jobDescriptionId),
    ]);

    const base = revisions.find((revision) => revision.action === "base") ?? revisions[0] ?? null;
    const current =
      revisions.find((revision) => revision.id === session.currentRevisionId) ??
      revisions[revisions.length - 1] ??
      null;

    return { session, revisions, base, current, job, keywords: keywordsFor(job) };
  },

  /** Opens a session from a stored resume, seeding revision 1 with the original. */
  async create(
    db: Db,
    userId: string,
    input: CreateOptimizationInput,
  ): Promise<OptimizationDetail> {
    const resume = await resumeService.textFor(db, userId, input.resumeId);
    if (!resume) throw new Error("Resume not found");
    if (resume.text.replace(/\s/g, "").length < getServerConfig().minResumeChars) {
      throw new Error("This resume has too little readable text to optimise.");
    }

    const job = await loadJob(db, userId, input.jobDescriptionId || null);
    const keywords = keywordsFor(job);

    const session = await optimizationRepository.createSession(db, userId, {
      resumeId: input.resumeId,
      jobDescriptionId: job?.id ?? null,
      title: input.title || `${resume.fileName}${job ? ` → ${job.title}` : ""}`,
      resumeName: resume.fileName,
      jobTitle: job?.title ?? "",
      baseContent: resume.text,
    });

    const [base] = await optimizationRepository.createRevisions(db, userId, [
      {
        sessionId: session.id,
        version: 1,
        action: "base",
        label: "Original resume",
        variantLabel: "",
        content: resume.text,
        changes: [],
        keywordsAdded: [],
        weakWordsRemoved: [],
        notes: "",
        metrics: computeOptimizationMetrics(resume.text, keywords),
        model: "",
        provider: "",
        parentRevisionId: null,
      },
    ]);

    if (!base) throw new Error("Could not seed the optimizer session");

    const updated = await optimizationRepository.updateSession(db, userId, session.id, {
      current_revision_id: base.id,
      revision_count: 1,
    });

    return {
      session: updated,
      revisions: [base],
      base,
      current: base,
      job,
      keywords,
    };
  },

  /**
   * Runs one optimizer action and tracks every generated version as its own
   * revision. Spends analysis quota because it is a metered AI call.
   */
  async optimize(db: Db, userId: string, input: OptimizeInput): Promise<OptimizeResult> {
    await usageService.assertWithinQuota(db, userId);

    const session = await this.get(db, userId, input.sessionId);
    const revisions = await optimizationRepository.listRevisions(db, userId, session.id);

    const sourceId = input.fromRevisionId || session.currentRevisionId;
    const source =
      revisions.find((revision) => revision.id === sourceId) ?? revisions[revisions.length - 1];
    if (!source) throw new Error("This session has no revision to optimise.");

    const job = await loadJob(db, userId, session.jobDescriptionId);
    const keywords = keywordsFor(job);
    const jobText = job ? htmlToPlainText(job.description).slice(0, 4000) : "";

    const { optimizeResumeContent } = await import("@/lib/ai/optimizer.server");
    const { variants, model, providerId } = await optimizeResumeContent({
      action: input.action,
      content: source.content,
      jobTitle: session.jobTitle || job?.title || "",
      keywords,
      variants: input.variants,
      instructions: [input.instructions, jobText ? `Job posting context:\n${jobText}` : ""]
        .filter(Boolean)
        .join("\n\n"),
    });

    const startVersion = await optimizationRepository.nextVersion(db, userId, session.id);
    const actionLabel = OPTIMIZER_ACTIONS_BY_ID[input.action].label;

    const inserts: RevisionInsert[] = variants.map((variant, index) => ({
      sessionId: session.id,
      version: startVersion + index,
      action: input.action,
      label: actionLabel,
      variantLabel: variants.length > 1 ? variant.label : "",
      content: variant.content,
      changes: variant.changes,
      keywordsAdded: variant.keywordsAdded,
      weakWordsRemoved: variant.weakWordsRemoved,
      notes: variant.notes,
      metrics: computeOptimizationMetrics(variant.content, keywords),
      model,
      provider: providerId,
      parentRevisionId: source.id,
    }));

    const created = await optimizationRepository.createRevisions(db, userId, inserts);
    // The strongest generated version becomes current; the rest stay in history.
    const best = created.reduce((winner, revision) =>
      revision.metrics.optimizationScore > winner.metrics.optimizationScore ? revision : winner,
    );

    const updated = await optimizationRepository.updateSession(db, userId, session.id, {
      current_revision_id: best.id,
      revision_count: revisions.length + created.length,
    });

    await usageService.recordAnalysis(db, userId);

    return { session: updated, created, current: best };
  },

  /** Stores a hand-edited version as a tracked revision. */
  async saveManual(db: Db, userId: string, input: SaveRevisionInput): Promise<OptimizeResult> {
    const session = await this.get(db, userId, input.sessionId);
    const revisions = await optimizationRepository.listRevisions(db, userId, session.id);
    const source = revisions.find((revision) => revision.id === session.currentRevisionId) ?? null;

    const job = await loadJob(db, userId, session.jobDescriptionId);
    const version = await optimizationRepository.nextVersion(db, userId, session.id);

    const [revision] = await optimizationRepository.createRevisions(db, userId, [
      {
        sessionId: session.id,
        version,
        action: "manual",
        label: input.label || "Manual edit",
        variantLabel: "",
        content: input.content,
        changes: ["Edited by hand in the optimizer workspace."],
        keywordsAdded: [],
        weakWordsRemoved: [],
        notes: "",
        metrics: computeOptimizationMetrics(input.content, keywordsFor(job)),
        model: "",
        provider: "",
        parentRevisionId: source?.id ?? null,
      },
    ]);
    if (!revision) throw new Error("Could not save this edit");

    const updated = await optimizationRepository.updateSession(db, userId, session.id, {
      current_revision_id: revision.id,
      revision_count: revisions.length + 1,
    });

    return { session: updated, created: [revision], current: revision };
  },

  /**
   * Restores an earlier revision by appending it as a new one, so history stays
   * append-only and the restore itself can be undone.
   */
  async revert(
    db: Db,
    userId: string,
    input: { sessionId: string; revisionId: string },
  ): Promise<OptimizeResult> {
    const session = await this.get(db, userId, input.sessionId);
    const revisions = await optimizationRepository.listRevisions(db, userId, session.id);
    const target = revisions.find((revision) => revision.id === input.revisionId);
    if (!target) throw new Error("That revision no longer exists");

    if (session.currentRevisionId === target.id) {
      return { session, created: [], current: target };
    }

    const job = await loadJob(db, userId, session.jobDescriptionId);
    const version = await optimizationRepository.nextVersion(db, userId, session.id);

    const [revision] = await optimizationRepository.createRevisions(db, userId, [
      {
        sessionId: session.id,
        version,
        action: "revert",
        label: `Restored v${target.version}`,
        variantLabel: target.variantLabel,
        content: target.content,
        changes: [`Restored the content of v${target.version} (${revisionActionLabel(target.action)}).`],
        keywordsAdded: target.keywordsAdded,
        weakWordsRemoved: target.weakWordsRemoved,
        notes: target.notes,
        metrics: computeOptimizationMetrics(target.content, keywordsFor(job)),
        model: target.model,
        provider: target.provider,
        parentRevisionId: target.id,
      },
    ]);
    if (!revision) throw new Error("Could not restore that revision");

    const updated = await optimizationRepository.updateSession(db, userId, session.id, {
      current_revision_id: revision.id,
      revision_count: revisions.length + 1,
    });

    return { session: updated, created: [revision], current: revision };
  },

  /** Undo: steps back to the revision that preceded the current one. */
  async undo(db: Db, userId: string, sessionId: string): Promise<OptimizeResult> {
    const session = await this.get(db, userId, sessionId);
    const revisions = await optimizationRepository.listRevisions(db, userId, sessionId);
    const index = revisions.findIndex((revision) => revision.id === session.currentRevisionId);
    const previous = index > 0 ? revisions[index - 1] : null;
    if (!previous) throw new Error("There is nothing to undo yet.");
    return this.revert(db, userId, { sessionId, revisionId: previous.id });
  },

  async rename(
    db: Db,
    userId: string,
    id: string,
    title: string,
  ): Promise<OptimizationSessionRecord> {
    return optimizationRepository.updateSession(db, userId, id, { title });
  },

  async remove(db: Db, userId: string, id: string): Promise<void> {
    await this.get(db, userId, id);
    await optimizationRepository.removeSession(db, userId, id);
  },

  /** Deletes one revision. The base and current revisions are protected. */
  async removeRevision(
    db: Db,
    userId: string,
    input: { sessionId: string; revisionId: string },
  ): Promise<OptimizationDetail> {
    const session = await this.get(db, userId, input.sessionId);
    const revisions = await optimizationRepository.listRevisions(db, userId, session.id);
    const target = revisions.find((revision) => revision.id === input.revisionId);
    if (!target) throw new Error("That revision no longer exists");
    if (target.action === "base") throw new Error("The original resume can't be deleted.");
    if (session.currentRevisionId === target.id) {
      throw new Error("Switch to another revision before deleting this one.");
    }

    await optimizationRepository.removeRevision(db, userId, target.id);
    await optimizationRepository.updateSession(db, userId, session.id, {
      revision_count: Math.max(1, revisions.length - 1),
    });
    return this.getDetail(db, userId, session.id);
  },

  /** Plain-text export of one revision. */
  async exportRevision(
    db: Db,
    userId: string,
    input: { sessionId: string; revisionId: string },
  ): Promise<{ fileName: string; text: string }> {
    const session = await this.get(db, userId, input.sessionId);
    const revision = await optimizationRepository.findRevision(db, userId, input.revisionId);
    if (!revision || revision.sessionId !== session.id) throw new Error("Revision not found");
    const slug =
      (session.title || session.resumeName).replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() ||
      "resume";
    return { fileName: `${slug}-v${revision.version}.txt`, text: revision.content };
  },
};
