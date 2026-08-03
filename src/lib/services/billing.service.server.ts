/**
 * Billing business logic. Provider-agnostic: it asks the active
 * `PaymentProvider` to perform the money side, then persists the resulting
 * subscription, invoice, payment, credit and audit state locally.
 */
import type { BillingActionResult, BillingOverview, SubscriptionRecord } from "@/lib/dto";
import {
  monthlyEquivalent,
  planById,
  planChangeKind,
  planPrice,
  type BillingInterval,
  type PlanId,
} from "@/lib/payments/plans";
import { getPaymentProvider } from "@/lib/payments/registry.server";
import type { PaymentContext, PaymentProvider, PlanSelection } from "@/lib/payments/provider";
import type { Db } from "@/lib/repositories/base.server";
import {
  billingRepository,
  summariseCredits,
  type SubscriptionPatch,
} from "@/lib/repositories/billing.repository.server";
import { profileRepository } from "@/lib/repositories/profile.repository.server";
import { usageService } from "@/lib/services/usage.service.server";

const DEFAULT_SUBSCRIPTION: SubscriptionRecord = {
  plan: "free",
  status: "active",
  provider: "manual",
  interval: "month",
  currency: "USD",
  amount: 0,
  currentPeriodStart: null,
  currentPeriodEnd: null,
  trialEnd: null,
  cancelAtPeriodEnd: false,
  canceledAt: null,
  pendingPlan: null,
  providerCustomerId: null,
  providerSubscriptionId: null,
};

function addInterval(from: Date, interval: BillingInterval, count = 1): Date {
  const next = new Date(from);
  if (interval === "year") next.setUTCFullYear(next.getUTCFullYear() + count);
  else next.setUTCMonth(next.getUTCMonth() + count);
  return next;
}

function addDays(from: Date, days: number): Date {
  const next = new Date(from);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function invoiceNumber(): string {
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  return `INV-${stamp}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

async function buildContext(db: Db, userId: string): Promise<PaymentContext> {
  const [profile, subscription] = await Promise.all([
    profileRepository.find(db, userId),
    billingRepository.findSubscription(db, userId),
  ]);
  return {
    userId,
    email: "",
    customerName: profile.fullName,
    customerId: subscription?.providerCustomerId ?? null,
    subscriptionId: subscription?.providerSubscriptionId ?? null,
  };
}

async function currentSubscription(db: Db, userId: string): Promise<SubscriptionRecord> {
  return (await billingRepository.findSubscription(db, userId)) ?? DEFAULT_SUBSCRIPTION;
}

/** Records a paid cycle: invoice + payment + credit grant, in one place. */
async function recordPaidCycle(
  db: Db,
  userId: string,
  provider: PaymentProvider,
  selection: PlanSelection,
  periodStart: Date,
  periodEnd: Date,
): Promise<void> {
  const plan = planById(selection.planId);
  const amount = planPrice(plan, selection.interval);
  const invoiceId = await billingRepository.createInvoice(db, userId, {
    provider: provider.id,
    number: invoiceNumber(),
    description: `${plan.name} plan — billed per ${selection.interval}`,
    plan: plan.id,
    status: amount > 0 ? "paid" : "void",
    amount,
    tax: 0,
    currency: plan.currency,
    periodStart: periodStart.toISOString(),
    periodEnd: periodEnd.toISOString(),
    paidAt: amount > 0 ? new Date().toISOString() : null,
  });

  if (amount > 0) {
    await billingRepository.createPayment(db, userId, {
      invoiceId,
      provider: provider.id,
      status: "succeeded",
      amount,
      currency: plan.currency,
      method: provider.id === "manual" ? "offline" : "card",
      description: `${plan.name} plan subscription`,
    });
  }

  if (plan.creditsPerCycle > 0) {
    await billingRepository.addCredits(db, userId, {
      amount: plan.creditsPerCycle,
      reason: `${plan.name} plan cycle credits`,
      kind: "grant",
      referenceId: invoiceId,
    });
  }
}

async function activate(
  db: Db,
  userId: string,
  provider: PaymentProvider,
  selection: PlanSelection,
  options: { trialDays?: number } = {},
): Promise<void> {
  const plan = planById(selection.planId);
  const now = new Date();
  const trialDays = options.trialDays ?? 0;
  const periodEnd = trialDays > 0 ? addDays(now, trialDays) : addInterval(now, selection.interval);

  const patch: SubscriptionPatch = {
    plan: plan.id,
    status: trialDays > 0 ? "trialing" : "active",
    provider: provider.id,
    interval: selection.interval,
    currency: plan.currency,
    amount: planPrice(plan, selection.interval),
    current_period_start: now.toISOString(),
    current_period_end: periodEnd.toISOString(),
    trial_end: trialDays > 0 ? periodEnd.toISOString() : null,
    cancel_at_period_end: false,
    canceled_at: null,
    pending_plan: null,
  };
  await billingRepository.upsertSubscription(db, userId, patch);

  if (trialDays === 0) {
    await recordPaidCycle(db, userId, provider, selection, now, periodEnd);
  }
}

export const billingService = {
  async getOverview(db: Db, userId: string): Promise<BillingOverview> {
    const provider = getPaymentProvider();
    const [subscription, usage, creditEntries, invoices, payments, events] = await Promise.all([
      currentSubscription(db, userId),
      usageService.getPlanState(db, userId),
      billingRepository.listCredits(db, userId),
      billingRepository.listInvoices(db, userId),
      billingRepository.listPayments(db, userId),
      billingRepository.listEvents(db, userId),
    ]);

    return {
      provider: provider.id,
      providerConfigured: provider.isConfigured,
      hostedCheckout: provider.hostedCheckout,
      subscription,
      usage,
      credits: summariseCredits(creditEntries),
      invoices,
      payments,
      events,
      trialAvailable:
        subscription.plan === "free" &&
        !subscription.trialEnd &&
        !events.some((event) => event.type === "trial_started"),
    };
  },

  async startCheckout(db: Db, userId: string, selection: PlanSelection): Promise<BillingActionResult> {
    const provider = getPaymentProvider();
    const current = await currentSubscription(db, userId);
    const ctx = await buildContext(db, userId);
    const intent = await provider.startCheckout(ctx, selection);

    if (intent.mode === "internal") {
      await activate(db, userId, provider, selection);
      await billingRepository.createEvent(db, userId, {
        provider: provider.id,
        type: "subscription_started",
        fromPlan: current.plan,
        toPlan: selection.planId,
        note: intent.message,
      });
    }

    return {
      ok: true,
      provider: provider.id,
      mode: intent.mode,
      redirectUrl: intent.redirectUrl,
      message: intent.message,
    };
  },

  async startTrial(db: Db, userId: string, planId: PlanId): Promise<BillingActionResult> {
    const provider = getPaymentProvider();
    const current = await currentSubscription(db, userId);
    if (current.trialEnd) throw new Error("A trial has already been used on this account.");

    const plan = planById(planId);
    if (plan.trialDays <= 0) throw new Error(`The ${plan.name} plan has no trial.`);

    const ctx = await buildContext(db, userId);
    const selection: PlanSelection = { planId, interval: "month" };
    const result = await provider.startTrial(ctx, selection);
    await activate(db, userId, provider, selection, { trialDays: plan.trialDays });
    await billingRepository.addCredits(db, userId, {
      amount: plan.creditsPerCycle,
      reason: `${plan.name} trial credits`,
      kind: "trial",
    });
    await billingRepository.createEvent(db, userId, {
      provider: provider.id,
      type: "trial_started",
      fromPlan: current.plan,
      toPlan: planId,
      note: `${plan.trialDays}-day trial`,
    });

    return {
      ok: true,
      provider: provider.id,
      mode: "internal",
      redirectUrl: null,
      message: result.message,
    };
  },

  /** Single entry point for both directions — the catalog decides which it is. */
  async changePlan(db: Db, userId: string, selection: PlanSelection): Promise<BillingActionResult> {
    const provider = getPaymentProvider();
    const current = await currentSubscription(db, userId);
    const kind = planChangeKind(current.plan, selection.planId);
    const ctx = await buildContext(db, userId);

    if (kind === "same" && current.interval === selection.interval) {
      throw new Error("You're already on this plan.");
    }

    if (kind === "downgrade") {
      const result = await provider.downgrade(ctx, selection);
      await billingRepository.upsertSubscription(db, userId, {
        pending_plan: selection.planId,
        cancel_at_period_end: selection.planId === "free",
      });
      await billingRepository.createEvent(db, userId, {
        provider: provider.id,
        type: "downgrade_scheduled",
        fromPlan: current.plan,
        toPlan: selection.planId,
        note: result.message,
      });
      return {
        ok: true,
        provider: provider.id,
        mode: "internal",
        redirectUrl: null,
        message: result.message,
      };
    }

    const result = await provider.upgrade(ctx, selection);
    if (provider.hostedCheckout) {
      const intent = await provider.startCheckout(ctx, selection);
      return {
        ok: true,
        provider: provider.id,
        mode: intent.mode,
        redirectUrl: intent.redirectUrl,
        message: intent.message,
      };
    }

    await activate(db, userId, provider, selection);
    await billingRepository.createEvent(db, userId, {
      provider: provider.id,
      type: kind === "upgrade" ? "upgraded" : "interval_changed",
      fromPlan: current.plan,
      toPlan: selection.planId,
      note: result.message,
    });
    return {
      ok: true,
      provider: provider.id,
      mode: "internal",
      redirectUrl: null,
      message: result.message,
    };
  },

  async cancel(
    db: Db,
    userId: string,
    input: { atPeriodEnd: boolean; reason: string },
  ): Promise<BillingActionResult> {
    const provider = getPaymentProvider();
    const current = await currentSubscription(db, userId);
    if (current.plan === "free") throw new Error("There's no paid subscription to cancel.");

    const ctx = await buildContext(db, userId);
    const result = await provider.cancel(ctx, input.atPeriodEnd);

    await billingRepository.upsertSubscription(
      db,
      userId,
      input.atPeriodEnd
        ? { cancel_at_period_end: true, pending_plan: "free" }
        : {
            plan: "free",
            status: "canceled",
            amount: 0,
            cancel_at_period_end: false,
            canceled_at: new Date().toISOString(),
            pending_plan: null,
            current_period_end: null,
            trial_end: null,
          },
    );
    await billingRepository.createEvent(db, userId, {
      provider: provider.id,
      type: input.atPeriodEnd ? "cancellation_scheduled" : "canceled",
      fromPlan: current.plan,
      toPlan: "free",
      note: input.reason || result.message,
    });

    return {
      ok: true,
      provider: provider.id,
      mode: "internal",
      redirectUrl: null,
      message: result.message,
    };
  },

  async resume(db: Db, userId: string): Promise<BillingActionResult> {
    const provider = getPaymentProvider();
    const current = await currentSubscription(db, userId);
    if (!current.cancelAtPeriodEnd && !current.pendingPlan) {
      throw new Error("Nothing to resume — your subscription is already active.");
    }

    const ctx = await buildContext(db, userId);
    const result = await provider.resume(ctx);
    await billingRepository.upsertSubscription(db, userId, {
      cancel_at_period_end: false,
      pending_plan: null,
      canceled_at: null,
      status: "active",
    });
    await billingRepository.createEvent(db, userId, {
      provider: provider.id,
      type: "resumed",
      fromPlan: current.plan,
      toPlan: current.plan,
      note: result.message,
    });

    return {
      ok: true,
      provider: provider.id,
      mode: "internal",
      redirectUrl: null,
      message: result.message,
    };
  },

  async purchaseCredits(db: Db, userId: string, credits: number): Promise<BillingActionResult> {
    const provider = getPaymentProvider();
    const ctx = await buildContext(db, userId);
    const intent = await provider.purchaseCredits(ctx, credits);
    const current = await currentSubscription(db, userId);
    const plan = planById(current.plan);
    const unitPrice = monthlyEquivalent(planById("pro"), "month") / Math.max(1, planById("pro").creditsPerCycle);
    const amount = Math.round(unitPrice * credits * 100) / 100;

    if (intent.mode === "internal") {
      const invoiceId = await billingRepository.createInvoice(db, userId, {
        provider: provider.id,
        number: invoiceNumber(),
        description: `${credits} analysis credits`,
        plan: plan.id,
        status: "paid",
        amount,
        tax: 0,
        currency: plan.currency,
        periodStart: null,
        periodEnd: null,
        paidAt: new Date().toISOString(),
      });
      await billingRepository.createPayment(db, userId, {
        invoiceId,
        provider: provider.id,
        status: "succeeded",
        amount,
        currency: plan.currency,
        method: provider.id === "manual" ? "offline" : "card",
        description: `${credits} credit top-up`,
      });
      await billingRepository.addCredits(db, userId, {
        amount: credits,
        reason: "Credit top-up",
        kind: "topup",
        referenceId: invoiceId,
      });
    }

    return {
      ok: true,
      provider: provider.id,
      mode: intent.mode,
      redirectUrl: intent.redirectUrl,
      message: intent.message,
    };
  },
};
