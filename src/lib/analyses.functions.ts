import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { runAnalysisSchema, uuidSchema, type AnalysisResult, type Suggestion } from "@/lib/schemas";

export type AnalysisRecord = {
  id: string;
  resumeId: string | null;
  jobDescriptionId: string | null;
  resumeName: string;
  jobTitle: string;
  atsScore: number;
  keywordScore: number;
  skillsScore: number;
  experienceScore: number;
  educationScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: Suggestion[];
  summary: string;
  model: string;
  createdAt: string;
};

export const getPlanUsage = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { loadPlanState } = await import("@/lib/usage.server");
    return loadPlanState(context.supabase, context.userId);
  });

export const listAnalyses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { mapAnalysisRow } = await import("@/lib/analyses.server");
    const { data, error } = await context.supabase
      .from("analyses")
      .select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) throw new Error(error.message);
    return (data ?? []).map(mapAnalysisRow);
  });

export const getAnalysis = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: uuidSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { mapAnalysisRow } = await import("@/lib/analyses.server");
    const { data: row, error } = await context.supabase
      .from("analyses")
      .select("*")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!row) throw new Error("Analysis not found");
    return mapAnalysisRow(row);
  });

/** Returns the PDF report as base64 so the browser can save it as a file. */
export const getAnalysisReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: uuidSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { mapAnalysisRow } = await import("@/lib/analyses.server");
    const { buildAnalysisReportPdf } = await import("@/lib/report.server");

    const { data: row, error } = await context.supabase
      .from("analyses")
      .select("*")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!row) throw new Error("Analysis not found");

    const analysis = mapAnalysisRow(row);
    const bytes = await buildAnalysisReportPdf(analysis);
    const base64 = Buffer.from(bytes).toString("base64");
    const safeTitle = analysis.jobTitle.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "report";

    return { base64, fileName: `resumerank-${safeTitle}.pdf` };
  });


export const deleteAnalysis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: uuidSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("analyses")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);

    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const runAnalysis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => runAnalysisSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { assertWithinQuota, incrementUsage } = await import("@/lib/usage.server");
    const { analyzeResumeAgainstJob } = await import("@/lib/ai/analysis.server");
    const { mapAnalysisRow } = await import("@/lib/analyses.server");

    await assertWithinQuota(context.supabase, context.userId);

    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("AI is not configured for this project yet.");

    const [{ data: resume }, { data: job }] = await Promise.all([
      context.supabase
        .from("resumes")
        .select("id, file_name, extracted_text")
        .eq("id", data.resumeId)
        .eq("user_id", context.userId)
        .maybeSingle(),
      context.supabase
        .from("job_descriptions")
        .select("id, title, description")
        .eq("id", data.jobDescriptionId)
        .eq("user_id", context.userId)
        .maybeSingle(),
    ]);

    if (!resume) throw new Error("Resume not found");
    if (!job) throw new Error("Job description not found");

    const resumeText = (resume.extracted_text as string | null) ?? "";
    if (resumeText.replace(/\s/g, "").length < 200) {
      throw new Error("This resume has too little readable text to analyse.");
    }

    const { result, model } = await analyzeResumeAgainstJob({
      apiKey,
      resumeText,
      jobTitle: job.title as string,
      jobDescription: job.description as string,
    });

    const payload: AnalysisResult = result;

    const { data: inserted, error } = await context.supabase
      .from("analyses")
      .insert({
        user_id: context.userId,
        resume_id: resume.id,
        job_description_id: job.id,
        resume_name: resume.file_name,
        job_title: job.title,
        ats_score: payload.ats_score,
        keyword_score: payload.keyword_score,
        skills_score: payload.skills_score,
        experience_score: payload.experience_score,
        education_score: payload.education_score,
        matched_keywords: payload.matched_keywords,
        missing_keywords: payload.missing_keywords,
        suggestions: payload.suggestions,
        summary: payload.summary,
        model,
      })
      .select("*")
      .single();

    if (error || !inserted) throw new Error(error?.message ?? "Could not save the analysis");

    await incrementUsage(context.supabase, context.userId);

    return mapAnalysisRow(inserted);
  });
