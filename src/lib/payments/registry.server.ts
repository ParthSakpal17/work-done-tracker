/**
 * Payment provider registry. Resolves the active provider from configuration so
 * business logic never references a specific gateway.
 */
import { manualPaymentProvider } from "@/lib/payments/adapters/manual.adapter.server";
import { createUnconfiguredProvider } from "@/lib/payments/adapters/unconfigured.adapter.server";
import {
  PAYMENT_PROVIDER_IDS,
  type PaymentProvider,
  type PaymentProviderId,
} from "@/lib/payments/provider";

function build(id: PaymentProviderId): PaymentProvider {
  switch (id) {
    case "manual":
      return manualPaymentProvider;
    case "stripe":
    case "paddle":
    case "lemonsqueezy":
      return createUnconfiguredProvider(id, { hostedCheckout: true });
    case "razorpay":
    case "cashfree":
      return createUnconfiguredProvider(id, { hostedCheckout: false });
  }
}

export function resolvePaymentProviderId(preferred?: string): PaymentProviderId {
  const candidate = (preferred ?? process.env["PAYMENT_PROVIDER"] ?? "manual").trim().toLowerCase();
  return (PAYMENT_PROVIDER_IDS as readonly string[]).includes(candidate)
    ? (candidate as PaymentProviderId)
    : "manual";
}

export function getPaymentProvider(preferred?: string): PaymentProvider {
  return build(resolvePaymentProviderId(preferred));
}

export function listPaymentProviders(): PaymentProvider[] {
  return PAYMENT_PROVIDER_IDS.map((id) => build(id));
}
