import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { AdminOverview, AdminUserRow } from "@/lib/dto";

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminOverview> => {
    const { adminService } = await import("@/lib/services/profile.service.server");
    return adminService.overview(context.supabase, context.userId);
  });

export const listAdminUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminUserRow[]> => {
    const { adminService } = await import("@/lib/services/profile.service.server");
    return adminService.users(context.supabase, context.userId);
  });
