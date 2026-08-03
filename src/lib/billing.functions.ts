import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { BillingActionResult, BillingOverview } from "@/lib/dto";
import {
  cancelSubscriptionSchema,
  planSelectionSchema,
  purchaseCreditsSchema,
} from "@/lib/schemas";

export const getBillingOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<BillingOverview> => {
    const { billingService } = await import("@/lib/services/billing.service.server");
    return billingService.getOverview(context.supabase, context.userId);
  });

export const startSubscriptionCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => planSelectionSchema.parse(input))
  .handler(async ({ data, context }): Promise<BillingActionResult> => {
    const { billingService } = await import("@/lib/services/billing.service.server");
    return billingService.startCheckout(context.supabase, context.userId, data);
  });

export const changeSubscriptionPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => planSelectionSchema.parse(input))
  .handler(async ({ data, context }): Promise<BillingActionResult> => {
    const { billingService } = await import("@/lib/services/billing.service.server");
    return billingService.changePlan(context.supabase, context.userId, data);
  });

export const startSubscriptionTrial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => planSelectionSchema.parse(input))
  .handler(async ({ data, context }): Promise<BillingActionResult> => {
    const { billingService } = await import("@/lib/services/billing.service.server");
    return billingService.startTrial(context.supabase, context.userId, data.planId);
  });

export const cancelSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => cancelSubscriptionSchema.parse(input))
  .handler(async ({ data, context }): Promise<BillingActionResult> => {
    const { billingService } = await import("@/lib/services/billing.service.server");
    return billingService.cancel(context.supabase, context.userId, data);
  });

export const resumeSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<BillingActionResult> => {
    const { billingService } = await import("@/lib/services/billing.service.server");
    return billingService.resume(context.supabase, context.userId);
  });

export const purchaseCredits = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => purchaseCreditsSchema.parse(input))
  .handler(async ({ data, context }): Promise<BillingActionResult> => {
    const { billingService } = await import("@/lib/services/billing.service.server");
    return billingService.purchaseCredits(context.supabase, context.userId, data.credits);
  });
