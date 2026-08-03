import { getAiConfig, getServerConfig } from "@/config/server.config";
import type { AnalysisRecord, ReportFileResult } from "@/lib/dto";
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

  async get(db: Db, userId: string, id: string): Promise<AnalysisRecord> {
    const record = await analysisRepository.findById(db, userId, id);
    if (!record) throw new Error("Analysis not found");
    return record;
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

    const { apiKey, model: configuredModel } = getAiConfig();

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
    const { result, model } = await analyzeResumeAgainstJob({
      apiKey,
      resumeText: resume.text,
      jobTitle: job.title,
      jobDescription: htmlToPlainText(job.description),
      ...(configuredModel ? { model: configuredModel } : {}),
    });

    const record = await analysisRepository.create(db, userId, {
      resumeId: input.resumeId,
      jobDescriptionId: input.jobDescriptionId,
      resumeName: resume.fileName,
      jobTitle: job.title,
      model,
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
