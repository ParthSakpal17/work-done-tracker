import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type {
  MutationResult,
  Paginated,
  ResumePreview,
  ResumeRecord,
  SignedUrlResult,
} from "@/lib/dto";
import {
  createResumeSchema,
  renameResumeSchema,
  replaceResumeSchema,
  resumeListQuerySchema,
  toggleFavoriteSchema,
  uuidSchema,
} from "@/lib/schemas";

const idSchema = z.object({ id: uuidSchema });

export const listResumes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => resumeListQuerySchema.parse(input ?? {}))
  .handler(async ({ data, context }): Promise<Paginated<ResumeRecord>> => {
    const { resumeService } = await import("@/lib/services/resume.service.server");
    return resumeService.list(context.supabase, context.userId, data);
  });

export const getResume = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<ResumeRecord> => {
    const { resumeService } = await import("@/lib/services/resume.service.server");
    return resumeService.get(context.supabase, context.userId, data.id);
  });

export const getResumePreviewData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<ResumePreview> => {
    const { resumeService } = await import("@/lib/services/resume.service.server");
    return resumeService.preview(context.supabase, context.userId, data.id);
  });

/** Called after the browser uploads straight to private storage. */
export const registerResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => createResumeSchema.parse(input))
  .handler(async ({ data, context }): Promise<ResumeRecord> => {
    const { resumeService } = await import("@/lib/services/resume.service.server");
    return resumeService.register(context.supabase, context.userId, data);
  });

export const replaceResumeFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => replaceResumeSchema.parse(input))
  .handler(async ({ data, context }): Promise<ResumeRecord> => {
    const { resumeService } = await import("@/lib/services/resume.service.server");
    return resumeService.replaceFile(context.supabase, context.userId, data);
  });

export const renameResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => renameResumeSchema.parse(input))
  .handler(async ({ data, context }): Promise<ResumeRecord> => {
    const { resumeService } = await import("@/lib/services/resume.service.server");
    return resumeService.rename(context.supabase, context.userId, data.id, data.title);
  });

export const setResumeFavorite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => toggleFavoriteSchema.parse(input))
  .handler(async ({ data, context }): Promise<ResumeRecord> => {
    const { resumeService } = await import("@/lib/services/resume.service.server");
    return resumeService.setFavorite(context.supabase, context.userId, data.id, data.isFavorite);
  });

export const duplicateResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<ResumeRecord> => {
    const { resumeService } = await import("@/lib/services/resume.service.server");
    return resumeService.duplicate(context.supabase, context.userId, data.id);
  });

export const deleteResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<MutationResult> => {
    const { resumeService } = await import("@/lib/services/resume.service.server");
    await resumeService.remove(context.supabase, context.userId, data.id);
    return { ok: true };
  });

export const createResumeDownloadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<SignedUrlResult> => {
    const { resumeService } = await import("@/lib/services/resume.service.server");
    return resumeService.createDownloadUrl(context.supabase, context.userId, data.id);
  });
