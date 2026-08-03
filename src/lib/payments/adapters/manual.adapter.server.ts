/**
 * Manual (offline) payment provider.
 *
 * Used until a real gateway is connected: it performs no network calls and
 * simply tells the service layer to apply changes locally, recording invoices
 * and payment history so every billing screen works end to end.
 */
import {
  type CheckoutIntent,
  type PaymentContext,
  type PaymentProvider,
  type PlanSelection,
  type ProviderMutationResult,
} from "@/lib/payments/provider";

function reference(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export const manualPaymentProvider: PaymentProvider = {
  id: "manual",
  isConfigured: true,
  hostedCheckout: false,

  async startCheckout(_ctx: PaymentContext, selection: PlanSelection): Promise<CheckoutIntent> {
    return {
      provider: "manual",
      mode: "internal",
      redirectUrl: null,
      reference: reference("chk"),
      message: `Activated the ${selection.planId} plan billed per ${selection.interval}.`,
    };
  },

  async startTrial(_ctx, selection): Promise<ProviderMutationResult> {
    return {
      provider: "manual",
      message: `Trial started on the ${selection.planId} plan.`,
      effectiveAt: null,
    };
  },

  async upgrade(_ctx, selection): Promise<ProviderMutationResult> {
    return {
      provider: "manual",
      message: `Upgraded to ${selection.planId}. The change is effective immediately.`,
      effectiveAt: null,
    };
  },

  async downgrade(_ctx, selection): Promise<ProviderMutationResult> {
    return {
      provider: "manual",
      message: `Downgrade to ${selection.planId} scheduled for the end of the current period.`,
      effectiveAt: null,
    };
  },

  async cancel(_ctx, atPeriodEnd): Promise<ProviderMutationResult> {
    return {
      provider: "manual",
      message: atPeriodEnd
        ? "Subscription will end at the end of the current period."
        : "Subscription canceled.",
      effectiveAt: null,
    };
  },

  async resume(): Promise<ProviderMutationResult> {
    return { provider: "manual", message: "Subscription resumed.", effectiveAt: null };
  },

  async purchaseCredits(_ctx, credits): Promise<CheckoutIntent> {
    return {
      provider: "manual",
      mode: "internal",
      redirectUrl: null,
      reference: reference("crd"),
      message: `${credits} credits added to your balance.`,
    };
  },

  async billingPortalUrl(): Promise<string | null> {
    return null;
  },
};
