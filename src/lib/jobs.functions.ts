import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { JobRecord, JobVersionRecord, MutationResult, Paginated } from "@/lib/dto";
import {
  jobDescriptionSchema,
  jobEnrichSchema,
  jobFlagSchema,
  jobListQuerySchema,
  jobVersionRestoreSchema,
  updateJobDescriptionSchema,
  uuidSchema,
  type JobInsights,
} from "@/lib/schemas";

const idSchema = z.object({ id: uuidSchema });

export const listJobDescriptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => jobListQuerySchema.parse(input ?? {}))
  .handler(async ({ data, context }): Promise<Paginated<JobRecord>> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    return jobService.list(context.supabase, context.userId, data);
  });

export const getJobDescription = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<JobRecord> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    return jobService.get(context.supabase, context.userId, data.id);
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
  .handler(async ({ data, context }): Promise<JobRecord> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    return jobService.update(context.supabase, context.userId, data);
  });

export const deleteJobDescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<MutationResult> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    await jobService.remove(context.supabase, context.userId, data.id);
    return { ok: true };
  });

export const duplicateJobDescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<JobRecord> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    return jobService.duplicate(context.supabase, context.userId, data.id);
  });

export const setJobFavorite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => jobFlagSchema.parse(input))
  .handler(async ({ data, context }): Promise<JobRecord> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    return jobService.setFavorite(context.supabase, context.userId, data.id, data.value);
  });

export const setJobArchived = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => jobFlagSchema.parse(input))
  .handler(async ({ data, context }): Promise<JobRecord> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    return jobService.setArchived(context.supabase, context.userId, data.id, data.value);
  });

export const listJobVersions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<JobVersionRecord[]> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    return jobService.versions(context.supabase, context.userId, data.id);
  });

export const restoreJobVersion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => jobVersionRestoreSchema.parse(input))
  .handler(async ({ data, context }): Promise<JobRecord> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    return jobService.restoreVersion(context.supabase, context.userId, data.id, data.versionId);
  });

/** AI summary + keyword extraction for a saved job. */
export const enrichJobDescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => idSchema.parse(input))
  .handler(async ({ data, context }): Promise<JobRecord> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    return jobService.enrich(context.supabase, context.userId, data.id);
  });

/** AI structuring for an unsaved draft, used to pre-fill the create form. */
export const analyzeJobDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => jobEnrichSchema.parse(input))
  .handler(async ({ data }): Promise<JobInsights> => {
    const { jobService } = await import("@/lib/services/job.service.server");
    return jobService.analyzeDraft(data.title, data.description);
  });
