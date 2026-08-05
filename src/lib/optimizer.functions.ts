import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type {
  MutationResult,
  OptimizationDetail,
  OptimizationSessionRecord,
  OptimizeResult,
} from "@/lib/dto";
import {
  createOptimizationSchema,
  optimizeSchema,
  renameOptimizationSchema,
  revisionTargetSchema,
  saveRevisionSchema,
  uuidSchema,
} from "@/lib/schemas";

const idSchema = z.object({ id: uuidSchema });

export const listOptimizations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<OptimizationSessionRecord[]> => {
    const { optimizerService } = await import("@/lib/services/optimizer.service.server");
    return optimizerService.list(context.supabase, context.userId);
  });

export const getOptimization = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<OptimizationDetail> => {
    const { optimizerService } = await import("@/lib/services/optimizer.service.server");
    return optimizerService.getDetail(context.supabase, context.userId, data.id);
  });

export const createOptimization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => createOptimizationSchema.parse(input))
  .handler(async ({ data, context }): Promise<OptimizationDetail> => {
    const { optimizerService } = await import("@/lib/services/optimizer.service.server");
    return optimizerService.create(context.supabase, context.userId, data);
  });

export const runOptimization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => optimizeSchema.parse(input))
  .handler(async ({ data, context }): Promise<OptimizeResult> => {
    const { optimizerService } = await import("@/lib/services/optimizer.service.server");
    return optimizerService.optimize(context.supabase, context.userId, data);
  });

export const saveOptimizationRevision = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => saveRevisionSchema.parse(input))
  .handler(async ({ data, context }): Promise<OptimizeResult> => {
    const { optimizerService } = await import("@/lib/services/optimizer.service.server");
    return optimizerService.saveManual(context.supabase, context.userId, data);
  });

export const revertOptimizationRevision = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => revisionTargetSchema.parse(input))
  .handler(async ({ data, context }): Promise<OptimizeResult> => {
    const { optimizerService } = await import("@/lib/services/optimizer.service.server");
    return optimizerService.revert(context.supabase, context.userId, data);
  });

export const undoOptimization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<OptimizeResult> => {
    const { optimizerService } = await import("@/lib/services/optimizer.service.server");
    return optimizerService.undo(context.supabase, context.userId, data.id);
  });

export const deleteOptimizationRevision = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => revisionTargetSchema.parse(input))
  .handler(async ({ data, context }): Promise<OptimizationDetail> => {
    const { optimizerService } = await import("@/lib/services/optimizer.service.server");
    return optimizerService.removeRevision(context.supabase, context.userId, data);
  });

export const renameOptimization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => renameOptimizationSchema.parse(input))
  .handler(async ({ data, context }): Promise<OptimizationSessionRecord> => {
    const { optimizerService } = await import("@/lib/services/optimizer.service.server");
    return optimizerService.rename(context.supabase, context.userId, data.id, data.title);
  });

export const deleteOptimization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<MutationResult> => {
    const { optimizerService } = await import("@/lib/services/optimizer.service.server");
    await optimizerService.remove(context.supabase, context.userId, data.id);
    return { ok: true };
  });

export const exportOptimizationRevision = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => revisionTargetSchema.parse(input))
  .handler(async ({ data, context }): Promise<{ fileName: string; text: string }> => {
    const { optimizerService } = await import("@/lib/services/optimizer.service.server");
    return optimizerService.exportRevision(context.supabase, context.userId, data);
  });
