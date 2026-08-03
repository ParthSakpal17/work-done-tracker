import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { MutationResult, ProfileRecord } from "@/lib/dto";
import { profileSchema } from "@/lib/schemas";

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ProfileRecord> => {
    const { profileService } = await import("@/lib/services/profile.service.server");
    return profileService.get(context.supabase, context.userId);
  });

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => profileSchema.parse(input))
  .handler(async ({ data, context }): Promise<MutationResult> => {
    const { profileService } = await import("@/lib/services/profile.service.server");
    await profileService.updateName(context.supabase, context.userId, data.fullName ?? "");
    return { ok: true };
  });
