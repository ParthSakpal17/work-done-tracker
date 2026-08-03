import type {
  CreditEntryRecord,
  CreditsState,
  InvoiceRecord,
  PaymentRecord,
  SubscriptionEventRecord,
  SubscriptionRecord,
} from "@/lib/dto";
import { num, nullableStr, str, type Db, type Row } from "@/lib/repositories/base.server";

function toSubscription(row: Row): SubscriptionRecord {
  return {
    plan: str(row, "plan", "free"),
    status: str(row, "status", "active"),
    provider: str(row, "provider", "manual"),
    interval: str(row, "interval", "month"),
    currency: str(row, "currency", "USD"),
    amount: num(row, "amount"),
    currentPeriodStart: nullableStr(row, "current_period_start"),
    currentPeriodEnd: nullableStr(row, "current_period_end"),
    trialEnd: nullableStr(row, "trial_end"),
    cancelAtPeriodEnd: row["cancel_at_period_end"] === true,
    canceledAt: nullableStr(row, "canceled_at"),
    pendingPlan: nullableStr(row, "pending_plan"),
    providerCustomerId: nullableStr(row, "provider_customer_id"),
    providerSubscriptionId: nullableStr(row, "provider_subscription_id"),
  };
}

function toInvoice(row: Row): InvoiceRecord {
  return {
    id: str(row, "id"),
    provider: str(row, "provider", "manual"),
    number: str(row, "number"),
    description: str(row, "description"),
    plan: str(row, "plan", "free"),
    status: str(row, "status", "draft"),
    amount: num(row, "amount"),
    tax: num(row, "tax"),
    currency: str(row, "currency", "USD"),
    periodStart: nullableStr(row, "period_start"),
    periodEnd: nullableStr(row, "period_end"),
    issuedAt: str(row, "issued_at"),
    paidAt: nullableStr(row, "paid_at"),
    hostedUrl: nullableStr(row, "hosted_url"),
    pdfUrl: nullableStr(row, "pdf_url"),
  };
}

function toPayment(row: Row): PaymentRecord {
  return {
    id: str(row, "id"),
    invoiceId: nullableStr(row, "invoice_id"),
    provider: str(row, "provider", "manual"),
    status: str(row, "status", "succeeded"),
    amount: num(row, "amount"),
    currency: str(row, "currency", "USD"),
    method: str(row, "method"),
    description: str(row, "description"),
    failureReason: nullableStr(row, "failure_reason"),
    processedAt: str(row, "processed_at"),
  };
}

function toCreditEntry(row: Row): CreditEntryRecord {
  return {
    id: str(row, "id"),
    amount: num(row, "amount"),
    reason: str(row, "reason"),
    kind: str(row, "kind", "grant"),
    referenceId: nullableStr(row, "reference_id"),
    expiresAt: nullableStr(row, "expires_at"),
    createdAt: str(row, "created_at"),
  };
}

function toEvent(row: Row): SubscriptionEventRecord {
  return {
    id: str(row, "id"),
    provider: str(row, "provider", "manual"),
    type: str(row, "type"),
    fromPlan: str(row, "from_plan"),
    toPlan: str(row, "to_plan"),
    note: str(row, "note"),
    effectiveAt: str(row, "effective_at"),
    createdAt: str(row, "created_at"),
  };
}

export type SubscriptionPatch = Partial<{
  plan: string;
  status: string;
  provider: string;
  interval: string;
  currency: string;
  amount: number;
  current_period_start: string | null;
  current_period_end: string | null;
  trial_end: string | null;
  cancel_at_period_end: boolean;
  canceled_at: string | null;
  pending_plan: string | null;
  provider_customer_id: string | null;
  provider_subscription_id: string | null;
}>;

export type InvoiceDraft = {
  provider: string;
  number: string;
  description: string;
  plan: string;
  status: string;
  amount: number;
  tax: number;
  currency: string;
  periodStart: string | null;
  periodEnd: string | null;
  paidAt: string | null;
};

export type PaymentDraft = {
  invoiceId: string | null;
  provider: string;
  status: string;
  amount: number;
  currency: string;
  method: string;
  description: string;
};

/** Only this module knows how billing rows are shaped in the database. */
export const billingRepository = {
  async findSubscription(db: Db, userId: string): Promise<SubscriptionRecord | null> {
    const { data, error } = await db
      .from("subscriptions")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? toSubscription(data as Row) : null;
  },

  async upsertSubscription(db: Db, userId: string, patch: SubscriptionPatch): Promise<void> {
    const { error } = await db
      .from("subscriptions")
      .upsert({ user_id: userId, ...patch }, { onConflict: "user_id" });
    if (error) throw new Error(error.message);
  },

  async listInvoices(db: Db, userId: string, limit = 50): Promise<InvoiceRecord[]> {
    const { data, error } = await db
      .from("invoices")
      .select("*")
      .eq("user_id", userId)
      .order("issued_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return ((data ?? []) as Row[]).map(toInvoice);
  },

  async createInvoice(db: Db, userId: string, draft: InvoiceDraft): Promise<string> {
    const { data, error } = await db
      .from("invoices")
      .insert({
        user_id: userId,
        provider: draft.provider,
        number: draft.number,
        description: draft.description,
        plan: draft.plan,
        status: draft.status,
        amount: draft.amount,
        tax: draft.tax,
        currency: draft.currency,
        period_start: draft.periodStart,
        period_end: draft.periodEnd,
        paid_at: draft.paidAt,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return str((data ?? {}) as Row, "id");
  },

  async listPayments(db: Db, userId: string, limit = 50): Promise<PaymentRecord[]> {
    const { data, error } = await db
      .from("payments")
      .select("*")
      .eq("user_id", userId)
      .order("processed_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return ((data ?? []) as Row[]).map(toPayment);
  },

  async createPayment(db: Db, userId: string, draft: PaymentDraft): Promise<void> {
    const { error } = await db.from("payments").insert({
      user_id: userId,
      invoice_id: draft.invoiceId,
      provider: draft.provider,
      status: draft.status,
      amount: draft.amount,
      currency: draft.currency,
      method: draft.method,
      description: draft.description,
    });
    if (error) throw new Error(error.message);
  },

  async listCredits(db: Db, userId: string, limit = 100): Promise<CreditEntryRecord[]> {
    const { data, error } = await db
      .from("credit_ledger")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return ((data ?? []) as Row[]).map(toCreditEntry);
  },

  async addCredits(
    db: Db,
    userId: string,
    entry: { amount: number; reason: string; kind: string; referenceId?: string | null },
  ): Promise<void> {
    const { error } = await db.from("credit_ledger").insert({
      user_id: userId,
      amount: entry.amount,
      reason: entry.reason,
      kind: entry.kind,
      reference_id: entry.referenceId ?? null,
    });
    if (error) throw new Error(error.message);
  },

  async listEvents(db: Db, userId: string, limit = 40): Promise<SubscriptionEventRecord[]> {
    const { data, error } = await db
      .from("subscription_events")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return ((data ?? []) as Row[]).map(toEvent);
  },

  async createEvent(
    db: Db,
    userId: string,
    event: { provider: string; type: string; fromPlan: string; toPlan: string; note: string },
  ): Promise<void> {
    const { error } = await db.from("subscription_events").insert({
      user_id: userId,
      provider: event.provider,
      type: event.type,
      from_plan: event.fromPlan,
      to_plan: event.toPlan,
      note: event.note,
    });
    if (error) throw new Error(error.message);
  },
};

export function summariseCredits(entries: CreditEntryRecord[]): CreditsState {
  let granted = 0;
  let used = 0;
  for (const entry of entries) {
    if (entry.amount >= 0) granted += entry.amount;
    else used += Math.abs(entry.amount);
  }
  return { balance: granted - used, granted, used, entries };
}
