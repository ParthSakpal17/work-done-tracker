import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type {
  AnalysisDetail,
  AnalysisRecord,
  Paginated,
  MutationResult,
  PlanState,
  ReportFileResult,
} from "@/lib/dto";
import {
  analysisFavoriteSchema,
  analysisIdsSchema,
  analysisListQuerySchema,
  runAnalysisSchema,
  uuidSchema,
} from "@/lib/schemas";

const idSchema = z.object({ id: uuidSchema });

export const getPlanUsage = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PlanState> => {
    const { usageService } = await import("@/lib/services/usage.service.server");
    return usageService.getPlanState(context.supabase, context.userId);
  });

export const listAnalyses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AnalysisRecord[]> => {
    const { analysisService } = await import("@/lib/services/analysis.service.server");
    return analysisService.list(context.supabase, context.userId);
  });

export const getAnalysis = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<AnalysisRecord> => {
    const { analysisService } = await import("@/lib/services/analysis.service.server");
    return analysisService.get(context.supabase, context.userId, data.id);
  });

export const getAnalysisDetail = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<AnalysisDetail> => {
    const { analysisService } = await import("@/lib/services/analysis.service.server");
    return analysisService.getDetail(context.supabase, context.userId, data.id);
  });

/** Returns the PDF report as base64 so the browser can save it as a file. */
export const getAnalysisReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<ReportFileResult> => {
    const { analysisService } = await import("@/lib/services/analysis.service.server");
    return analysisService.buildReport(context.supabase, context.userId, data.id);
  });

export const deleteAnalysis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<MutationResult> => {
    const { analysisService } = await import("@/lib/services/analysis.service.server");
    await analysisService.remove(context.supabase, context.userId, data.id);
    return { ok: true };
  });

export const listAnalysisPage = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => analysisListQuerySchema.parse(input))
  .handler(async ({ data, context }): Promise<Paginated<AnalysisRecord>> => {
    const { analysisService } = await import("@/lib/services/analysis.service.server");
    return analysisService.listPage(context.supabase, context.userId, data);
  });

export const setAnalysisFavorite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => analysisFavoriteSchema.parse(input))
  .handler(async ({ data, context }): Promise<AnalysisRecord> => {
    const { analysisService } = await import("@/lib/services/analysis.service.server");
    return analysisService.setFavorite(context.supabase, context.userId, data.id, data.isFavorite);
  });

export const duplicateAnalysis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<AnalysisRecord> => {
    const { analysisService } = await import("@/lib/services/analysis.service.server");
    return analysisService.duplicate(context.supabase, context.userId, data.id);
  });

export const rerunAnalysis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<AnalysisRecord> => {
    const { analysisService } = await import("@/lib/services/analysis.service.server");
    return analysisService.rerun(context.supabase, context.userId, data.id);
  });

export const deleteAnalyses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => analysisIdsSchema.parse(input))
  .handler(async ({ data, context }): Promise<MutationResult> => {
    const { analysisService } = await import("@/lib/services/analysis.service.server");
    await analysisService.removeMany(context.supabase, context.userId, data.ids);
    return { ok: true };
  });

export const exportAnalyses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => analysisIdsSchema.parse(input))
  .handler(async ({ data, context }): Promise<AnalysisRecord[]> => {
    const { analysisService } = await import("@/lib/services/analysis.service.server");
    return analysisService.export(context.supabase, context.userId, data.ids);
  });

export const runAnalysis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => runAnalysisSchema.parse(input))
  .handler(async ({ data, context }): Promise<AnalysisRecord> => {
    const { analysisService } = await import("@/lib/services/analysis.service.server");
    return analysisService.run(context.supabase, context.userId, data);
  });
