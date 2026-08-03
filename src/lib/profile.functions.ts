import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { profileSchema } from "@/lib/schemas";

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: profile }, { data: roles }] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("id, full_name, avatar_url, created_at")
        .eq("id", context.userId)
        .maybeSingle(),
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
    ]);

    return {
      id: context.userId,
      fullName: (profile?.full_name as string | null) ?? "",
      avatarUrl: (profile?.avatar_url as string | null) ?? null,
      createdAt: (profile?.created_at as string | null) ?? null,
      isAdmin: (roles ?? []).some((row) => row.role === "admin"),
    };
  });

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => profileSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({ full_name: data.fullName || null })
      .eq("id", context.userId);

    if (error) throw new Error(error.message);
    return { ok: true };
  });
