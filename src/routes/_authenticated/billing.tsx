import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, CreditCard } from "lucide-react";

import { CardsSkeleton, ErrorState } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { appConfig } from "@/config/app.config";
import { formatDate } from "@/lib/format";
import { planUsageQuery } from "@/lib/queries";

const TITLE = "Billing — ResumeRank AI";
const DESCRIPTION = "Your plan, monthly usage and upgrade options.";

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
      <CardsSkeleton count={2} />
    </PageShell>
  ),
  errorComponent: ({ error }) => (
    <PageShell title="Billing" description={DESCRIPTION}>
      <ErrorState error={error} />
    </PageShell>
  ),
});

const freeFeatures = [
  `${appConfig.freeAnalysesPerMonth} AI analyses per month`,
  "ATS score with keyword gaps",
  "PDF report downloads",
];

const proFeatures = [
  "Unlimited AI analyses",
  "Full history and comparisons",
  "Priority AI processing",
  "Email support",
];

function BillingPage() {
  const plan = useQuery(planUsageQuery);

  return (
    <PageShell title="Billing" description={DESCRIPTION}>
      {plan.isPending ? (
        <CardsSkeleton count={2} />
      ) : plan.isError ? (
        <ErrorState error={plan.error} onRetry={() => plan.refetch()} />
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
              <div>
                <CardTitle className="capitalize">{plan.data.plan} plan</CardTitle>
                <CardDescription>
                  {plan.data.limit === null
                    ? "Unlimited analyses included."
                    : `${plan.data.analysesUsed} of ${plan.data.limit} analyses used this month.`}
                </CardDescription>
              </div>
              <Badge variant="outline" className="capitalize">
                {plan.data.status}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              {plan.data.limit === null ? null : (
                <Progress value={(plan.data.analysesUsed / plan.data.limit) * 100} />
              )}
              <p className="text-sm text-muted-foreground">
                {plan.data.currentPeriodEnd
                  ? `Renews ${formatDate(plan.data.currentPeriodEnd)}.`
                  : `Usage resets on the 1st of each month.`}
              </p>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <PlanCard
              name="Free"
              price="$0"
              features={freeFeatures}
              current={plan.data.limit !== null}
            />
            <PlanCard
              name="Pro"
              price={appConfig.proPriceLabel}
              features={proFeatures}
              current={plan.data.limit === null}
              highlight
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Need to change your plan?</CardTitle>
              <CardDescription>
                Checkout isn't connected yet. Contact us at {appConfig.supportEmail} and we'll switch
                your plan over right away.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button asChild>
                <a href={`mailto:${appConfig.supportEmail}?subject=Upgrade%20to%20Pro`}>
                  <CreditCard className="size-4" aria-hidden="true" />
                  Contact us to upgrade
                </a>
              </Button>
              <Button asChild variant="outline">
                <Link to="/analyze">Run an analysis</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </PageShell>
  );
}

function PlanCard({
  name,
  price,
  features,
  current,
  highlight,
}: {
  name: string;
  price: string;
  features: string[];
  current: boolean;
  highlight?: boolean;
}) {
  return (
    <Card className={highlight ? "border-primary/50" : undefined}>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>{name}</CardTitle>
          {current ? <Badge>Current</Badge> : null}
        </div>
        <CardDescription className="font-display text-2xl font-bold text-foreground">
          {price}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2 text-sm text-muted-foreground">
          {features.map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
              {feature}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
