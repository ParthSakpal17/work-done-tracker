import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { jobDescriptionSchema, updateJobDescriptionSchema, uuidSchema } from "@/lib/schemas";

export const listJobDescriptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("job_descriptions")
      .select("id, title, company, description, created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => ({
      id: row.id as string,
      title: row.title as string,
      company: (row.company as string | null) ?? "",
      description: row.description as string,
      createdAt: row.created_at as string,
    }));
  });

export const createJobDescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => jobDescriptionSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: inserted, error } = await context.supabase
      .from("job_descriptions")
      .insert({
        user_id: context.userId,
        title: data.title,
        company: data.company || null,
        description: data.description,
      })
      .select("id, title, company, description, created_at")
      .single();

    if (error || !inserted) throw new Error(error?.message ?? "Could not save job description");

    return {
      id: inserted.id as string,
      title: inserted.title as string,
      company: (inserted.company as string | null) ?? "",
      description: inserted.description as string,
      createdAt: inserted.created_at as string,
    };
  });

export const updateJobDescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => updateJobDescriptionSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("job_descriptions")
      .update({
        title: data.title,
        company: data.company || null,
        description: data.description,
      })
      .eq("id", data.id)
      .eq("user_id", context.userId);

    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteJobDescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: uuidSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("job_descriptions")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);

    if (error) throw new Error(error.message);
    return { ok: true };
  });
