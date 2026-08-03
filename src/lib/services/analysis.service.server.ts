import { getServerConfig } from "@/config/server.config";
import type { AnalysisDetail, AnalysisRecord, Paginated, ReportFileResult } from "@/lib/dto";
import { analysisListQuerySchema, type AnalysisListQuery } from "@/lib/schemas";
import { analysisRepository } from "@/lib/repositories/analysis.repository.server";
import type { Db } from "@/lib/repositories/base.server";
import { htmlToPlainText } from "@/lib/jobs/rich-text";
import { jobRepository } from "@/lib/repositories/job.repository.server";
import { resumeService } from "@/lib/services/resume.service.server";
import { usageService } from "@/lib/services/usage.service.server";

export const analysisService = {
  list(db: Db, userId: string): Promise<AnalysisRecord[]> {
    return analysisRepository.listByUser(db, userId);
  },

  /** Paginated history page. Date bounds are widened to whole days here. */
  listPage(
    db: Db,
    userId: string,
    input: Partial<AnalysisListQuery> = {},
  ): Promise<Paginated<AnalysisRecord>> {
    const query = analysisListQuerySchema.parse(input);
    return analysisRepository.listPage(db, userId, {
      ...query,
      fromIso: query.from ? `${query.from}T00:00:00.000Z` : null,
      toIso: query.to ? `${query.to}T23:59:59.999Z` : null,
    });
  },

  setFavorite(db: Db, userId: string, id: string, isFavorite: boolean): Promise<AnalysisRecord> {
    return analysisRepository.setFavorite(db, userId, id, isFavorite);
  },

  duplicate(db: Db, userId: string, id: string): Promise<AnalysisRecord> {
    return analysisRepository.duplicate(db, userId, id);
  },

  removeMany(db: Db, userId: string, ids: string[]): Promise<void> {
    return analysisRepository.removeMany(db, userId, ids);
  },

  /** Full records for the selected rows — used by bulk JSON export. */
  export(db: Db, userId: string, ids: string[]): Promise<AnalysisRecord[]> {
    return analysisRepository.listByIds(db, userId, ids);
  },

  /** Scores the same resume against the same job again (spends quota). */
  async rerun(db: Db, userId: string, id: string): Promise<AnalysisRecord> {
    const previous = await this.get(db, userId, id);
    if (!previous.resumeId || !previous.jobDescriptionId) {
      throw new Error("This analysis is missing its resume or job description, so it can't be re-run.");
    }
    return this.run(db, userId, {
      resumeId: previous.resumeId,
      jobDescriptionId: previous.jobDescriptionId,
    });
  },

  async get(db: Db, userId: string, id: string): Promise<AnalysisRecord> {
    const record = await analysisRepository.findById(db, userId, id);
    if (!record) throw new Error("Analysis not found");
    return record;
  },

  /** Report payload: the analysis plus its documents, timeline and prior run. */
  async getDetail(db: Db, userId: string, id: string): Promise<AnalysisDetail> {
    const analysis = await this.get(db, userId, id);

    const [timeline, resume, job] = await Promise.all([
      analysisRepository.listRelated(db, userId, {
        resumeId: analysis.resumeId,
        jobDescriptionId: analysis.jobDescriptionId,
      }),
      analysis.resumeId
        ? resumeService.preview(db, userId, analysis.resumeId).catch(() => null)
        : Promise.resolve(null),
      analysis.jobDescriptionId
        ? jobRepository.findById(db, userId, analysis.jobDescriptionId).catch(() => null)
        : Promise.resolve(null),
    ]);

    const index = timeline.findIndex((entry) => entry.id === analysis.id);
    const previous = index > 0 ? (timeline[index - 1] ?? null) : null;

    return { analysis, previous, timeline, resume, job };
  },

  remove(db: Db, userId: string, id: string): Promise<void> {
    return analysisRepository.remove(db, userId, id);
  },

  async run(
    db: Db,
    userId: string,
    input: { resumeId: string; jobDescriptionId: string },
  ): Promise<AnalysisRecord> {
    await usageService.assertWithinQuota(db, userId);



    const [resume, job] = await Promise.all([
      resumeService.textFor(db, userId, input.resumeId),
      jobRepository.findById(db, userId, input.jobDescriptionId),
    ]);

    if (!resume) throw new Error("Resume not found");
    if (!job) throw new Error("Job description not found");

    if (resume.text.replace(/\s/g, "").length < getServerConfig().minResumeChars) {
      throw new Error("This resume has too little readable text to analyse.");
    }

    const { analyzeResumeAgainstJob } = await import("@/lib/ai/analysis.server");
    const { result, model, providerId } = await analyzeResumeAgainstJob({
      resumeText: resume.text,
      jobTitle: job.title,
      jobDescription: htmlToPlainText(job.description),
    });

    const record = await analysisRepository.create(db, userId, {
      resumeId: input.resumeId,
      jobDescriptionId: input.jobDescriptionId,
      resumeName: resume.fileName,
      jobTitle: job.title,
      model,
      provider: providerId,
      result,
    });


    await usageService.recordAnalysis(db, userId);
    return record;
  },

  async buildReport(db: Db, userId: string, id: string): Promise<ReportFileResult> {
    const analysis = await this.get(db, userId, id);
    const { buildAnalysisReportPdf } = await import("@/lib/report.server");
    const bytes = await buildAnalysisReportPdf(analysis);
    const safeTitle =
      analysis.jobTitle.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "report";

    return {
      base64: Buffer.from(bytes).toString("base64"),
      fileName: `resumerank-${safeTitle}.pdf`,
    };
  },
};
