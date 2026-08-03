/**
 * Provider-agnostic payment contract.
 *
 * Business logic (services, server functions, UI) depends only on these types.
 * Adding Stripe, Razorpay, LemonSqueezy, Paddle or Cashfree means implementing
 * `PaymentProvider` in a new adapter — nothing else changes.
 */
import type { BillingInterval, PlanId } from "@/lib/payments/plans";

export const PAYMENT_PROVIDER_IDS = [
  "manual",
  "stripe",
  "razorpay",
  "lemonsqueezy",
  "paddle",
  "cashfree",
] as const;
export type PaymentProviderId = (typeof PAYMENT_PROVIDER_IDS)[number];

export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "past_due"
  | "canceled"
  | "incomplete"
  | "paused";

export type InvoiceStatus = "draft" | "open" | "paid" | "void" | "uncollectible";
export type PaymentStatus = "succeeded" | "pending" | "failed" | "refunded";

/** Everything an adapter needs to act on behalf of one customer. */
export type PaymentContext = {
  userId: string;
  email: string;
  customerName: string;
  /** Provider customer/subscription references already stored locally. */
  customerId: string | null;
  subscriptionId: string | null;
};

export type PlanSelection = { planId: PlanId; interval: BillingInterval };

/**
 * Result of asking a provider to start or change a paid subscription.
 * `hosted` providers return a redirect URL; `internal` providers (e.g. the
 * manual/offline provider) apply the change directly.
 */
export type CheckoutIntent = {
  provider: PaymentProviderId;
  mode: "hosted" | "internal";
  redirectUrl: string | null;
  reference: string;
  message: string;
};

export type ProviderMutationResult = {
  provider: PaymentProviderId;
  message: string;
  /** Set when the change only takes effect at the end of the current period. */
  effectiveAt: string | null;
};

export interface PaymentProvider {
  readonly id: PaymentProviderId;
  /** False for adapters that are declared but not configured yet. */
  readonly isConfigured: boolean;
  /** True when the provider hosts its own checkout page. */
  readonly hostedCheckout: boolean;

  startCheckout(ctx: PaymentContext, selection: PlanSelection): Promise<CheckoutIntent>;
  startTrial(ctx: PaymentContext, selection: PlanSelection): Promise<ProviderMutationResult>;
  upgrade(ctx: PaymentContext, selection: PlanSelection): Promise<ProviderMutationResult>;
  downgrade(ctx: PaymentContext, selection: PlanSelection): Promise<ProviderMutationResult>;
  cancel(ctx: PaymentContext, atPeriodEnd: boolean): Promise<ProviderMutationResult>;
  resume(ctx: PaymentContext): Promise<ProviderMutationResult>;
  purchaseCredits(ctx: PaymentContext, credits: number): Promise<CheckoutIntent>;
  /** Optional hosted billing portal (Stripe/Paddle style). */
  billingPortalUrl(ctx: PaymentContext): Promise<string | null>;
}

export class PaymentProviderNotConfiguredError extends Error {
  constructor(public readonly provider: PaymentProviderId) {
    super(
      `The ${provider} payment provider isn't connected yet. Configure its credentials to enable checkout.`,
    );
    this.name = "PaymentProviderNotConfiguredError";
  }
}
