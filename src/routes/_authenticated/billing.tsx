import { createFileRoute } from "@tanstack/react-router";
import { Info } from "lucide-react";

import {
  CreditLedger,
  InvoiceTable,
  PaymentHistory,
  SubscriptionEvents,
} from "@/components/billing/billing-records";
import { PlanGrid } from "@/components/billing/plan-grid";
import {
  CreditsCard,
  SubscriptionCard,
  UsageCard,
} from "@/components/billing/subscription-panels";
import { CardsSkeleton, ErrorState, SuccessState } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useBilling } from "@/hooks/use-billing";

const TITLE = "Billing & plans — ResumeRank AI";
const DESCRIPTION = "Manage your plan, credits, invoices and payment history.";

export const Route = createFileRoute("/_authenticated/billing")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BillingPage,
  pendingComponent: () => (
    <PageShell title="Billing" description={DESCRIPTION}>
      <CardsSkeleton count={3} />
    </PageShell>
  ),
  errorComponent: ({ error }) => (
    <PageShell title="Billing" description={DESCRIPTION}>
      <ErrorState error={error} />
    </PageShell>
  ),
});

function BillingPage() {
  const {
    overview,
    interval,
    setInterval,
    pendingPlan,
    selectPlan,
    cancel,
    resume,
    topUp,
    isMutating,
  } = useBilling();

  return (
    <PageShell title="Billing" description={DESCRIPTION}>
      {overview.isPending ? (
        <CardsSkeleton count={3} />
      ) : overview.isError ? (
        <ErrorState error={overview.error} onRetry={() => overview.refetch()} />
      ) : (
        <div className="space-y-6">
          {overview.data.providerConfigured ? null : (
            <Alert>
              <Info className="size-4" aria-hidden="true" />
              <AlertTitle>Manual billing mode</AlertTitle>
              <AlertDescription>
                No payment provider is configured yet, so plan changes are applied directly and
                recorded as offline transactions. Connecting a provider later requires no changes to
                this page.
              </AlertDescription>
            </Alert>
          )}

          {overview.data.subscription.status === "trialing" ? (
            <SuccessState
              title="Trial active"
              description="You have full access to every paid feature until your trial ends."
            />
          ) : null}

          <div className="grid gap-4 lg:grid-cols-3">
            <SubscriptionCard
              subscription={overview.data.subscription}
              onCancel={(input) => cancel.mutate(input)}
              onResume={() => resume.mutate()}
              disabled={isMutating}
            />
            <UsageCard usage={overview.data.usage} />
            <CreditsCard
              credits={overview.data.credits}
              currency={overview.data.subscription.currency}
              onTopUp={(credits) => topUp.mutate(credits)}
              disabled={isMutating}
            />
          </div>

          <PlanGrid
            currentPlan={overview.data.subscription.plan}
            currentInterval={overview.data.subscription.interval}
            interval={interval}
            onIntervalChange={setInterval}
            trialAvailable={overview.data.trialAvailable}
            pendingPlan={pendingPlan}
            disabled={isMutating}
            onSelect={selectPlan}
          />

          <div className="grid gap-4 lg:grid-cols-2">
            <PaymentHistory payments={overview.data.payments} />
            <SubscriptionEvents events={overview.data.events} />
          </div>

          <InvoiceTable invoices={overview.data.invoices} />
          <CreditLedger entries={overview.data.credits.entries} />
        </div>
      )}
    </PageShell>
  );
}
