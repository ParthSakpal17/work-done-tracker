import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import {
  cancelSubscription,
  changeSubscriptionPlan,
  purchaseCredits,
  resumeSubscription,
  startSubscriptionCheckout,
  startSubscriptionTrial,
} from "@/lib/billing.functions";
import type { BillingActionResult } from "@/lib/dto";
import { errorMessage } from "@/lib/format";
import type { BillingInterval, PlanId } from "@/lib/payments/plans";
import { BILLING_KEY, billingOverviewQuery } from "@/lib/queries";

/**
 * All billing UI state and mutations. The hook knows nothing about payment
 * providers — it only calls the abstract billing server functions.
 */
export function useBilling() {
  const queryClient = useQueryClient();
  const overview = useQuery(billingOverviewQuery);
  const [interval, setInterval] = useState<BillingInterval>("month");
  const [pendingPlan, setPendingPlan] = useState<PlanId | null>(null);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: [BILLING_KEY] });
    void queryClient.invalidateQueries({ queryKey: ["plan-usage"] });
  };

  const settle = (result: BillingActionResult) => {
    if (result.mode === "hosted" && result.redirectUrl) {
      window.location.assign(result.redirectUrl);
      return;
    }
    toast.success(result.message);
    invalidate();
  };

  const fail = (error: unknown) => toast.error(errorMessage(error, "Billing action failed"));

  const checkout = useMutation({
    mutationFn: (planId: PlanId) => startSubscriptionCheckout({ data: { planId, interval } }),
    onSettled: () => setPendingPlan(null),
    onSuccess: settle,
    onError: fail,
  });

  const changePlan = useMutation({
    mutationFn: (planId: PlanId) => changeSubscriptionPlan({ data: { planId, interval } }),
    onSettled: () => setPendingPlan(null),
    onSuccess: settle,
    onError: fail,
  });

  const trial = useMutation({
    mutationFn: (planId: PlanId) => startSubscriptionTrial({ data: { planId, interval } }),
    onSettled: () => setPendingPlan(null),
    onSuccess: settle,
    onError: fail,
  });

  const cancel = useMutation({
    mutationFn: (input: { atPeriodEnd: boolean; reason: string }) =>
      cancelSubscription({ data: input }),
    onSuccess: settle,
    onError: fail,
  });

  const resume = useMutation({
    mutationFn: () => resumeSubscription({}),
    onSuccess: settle,
    onError: fail,
  });

  const topUp = useMutation({
    mutationFn: (credits: number) => purchaseCredits({ data: { credits } }),
    onSuccess: settle,
    onError: fail,
  });

  /** Chooses the right provider action for the requested plan. */
  const selectPlan = (planId: PlanId, action: "checkout" | "change" | "trial") => {
    setPendingPlan(planId);
    if (action === "trial") trial.mutate(planId);
    else if (action === "checkout") checkout.mutate(planId);
    else changePlan.mutate(planId);
  };

  return {
    overview,
    interval,
    setInterval,
    pendingPlan,
    selectPlan,
    cancel,
    resume,
    topUp,
    isMutating:
      checkout.isPending ||
      changePlan.isPending ||
      trial.isPending ||
      cancel.isPending ||
      resume.isPending ||
      topUp.isPending,
  };
}
