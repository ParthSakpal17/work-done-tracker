import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { JobRecord, MutationResult } from "@/lib/dto";
import { jobDescriptionSchema, updateJobDescriptionSchema, uuidSchema } from "@/lib/schemas";

export const listJobDescriptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<JobRecord[]> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    return jobService.list(context.supabase, context.userId);
  });

export const createJobDescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => jobDescriptionSchema.parse(input))
  .handler(async ({ data, context }): Promise<JobRecord> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    return jobService.create(context.supabase, context.userId, data);
  });

export const updateJobDescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => updateJobDescriptionSchema.parse(input))
  .handler(async ({ data, context }): Promise<MutationResult> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    const { id, ...rest } = data;
    await jobService.update(context.supabase, context.userId, id, rest);
    return { ok: true };
  });

export const deleteJobDescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: uuidSchema }).parse(input))
  .handler(async ({ data, context }): Promise<MutationResult> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    await jobService.remove(context.supabase, context.userId, data.id);
    return { ok: true };
  });
