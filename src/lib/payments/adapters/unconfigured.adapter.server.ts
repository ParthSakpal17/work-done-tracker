/**
 * Declared-but-not-connected providers (Stripe, Razorpay, LemonSqueezy, Paddle,
 * Cashfree). They satisfy the `PaymentProvider` contract so the UI and service
 * layer can already select them, and fail loudly with a single, consistent
 * error until credentials and gateway calls are wired in.
 */
import {
  PaymentProviderNotConfiguredError,
  type CheckoutIntent,
  type PaymentProvider,
  type PaymentProviderId,
  type ProviderMutationResult,
} from "@/lib/payments/provider";

export function createUnconfiguredProvider(
  id: PaymentProviderId,
  options: { hostedCheckout: boolean },
): PaymentProvider {
  const fail = (): never => {
    throw new PaymentProviderNotConfiguredError(id);
  };

  return {
    id,
    isConfigured: false,
    hostedCheckout: options.hostedCheckout,
    async startCheckout(): Promise<CheckoutIntent> {
      return fail();
    },
    async startTrial(): Promise<ProviderMutationResult> {
      return fail();
    },
    async upgrade(): Promise<ProviderMutationResult> {
      return fail();
    },
    async downgrade(): Promise<ProviderMutationResult> {
      return fail();
    },
    async cancel(): Promise<ProviderMutationResult> {
      return fail();
    },
    async resume(): Promise<ProviderMutationResult> {
      return fail();
    },
    async purchaseCredits(): Promise<CheckoutIntent> {
      return fail();
    },
    async billingPortalUrl(): Promise<string | null> {
      return null;
    },
  };
}
