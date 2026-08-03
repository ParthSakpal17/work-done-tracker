import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { MutationResult, ResumeRecord, SignedUrlResult } from "@/lib/dto";
import { createResumeSchema, uuidSchema } from "@/lib/schemas";

const idSchema = z.object({ id: uuidSchema });

export const listResumes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ResumeRecord[]> => {
    const { resumeService } = await import("@/lib/services/resume.service.server");
    return resumeService.list(context.supabase, context.userId);
  });

/** Called after the browser uploads straight to private storage. */
export const registerResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => createResumeSchema.parse(input))
  .handler(async ({ data, context }): Promise<ResumeRecord> => {
    const { resumeService } = await import("@/lib/services/resume.service.server");
    return resumeService.register(context.supabase, context.userId, data);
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
