import { Check, Loader2, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatMoney } from "@/lib/format";
import {
  PLAN_CATALOG,
  monthlyEquivalent,
  planChangeKind,
  planPrice,
  yearlySavingsPercent,
  type BillingInterval,
  type PlanId,
} from "@/lib/payments/plans";

export type PlanAction = "checkout" | "change" | "trial";

/** Reusable plan catalog grid with monthly/yearly toggle. */
export function PlanGrid({
  currentPlan,
  currentInterval,
  interval,
  onIntervalChange,
  trialAvailable,
  pendingPlan,
  disabled,
  onSelect,
}: {
  currentPlan: string;
  currentInterval: string;
  interval: BillingInterval;
  onIntervalChange: (interval: BillingInterval) => void;
  trialAvailable: boolean;
  pendingPlan: PlanId | null;
  disabled?: boolean;
  onSelect: (planId: PlanId, action: PlanAction) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Pick the plan that matches how often you tailor resumes.
        </p>
        <Tabs value={interval} onValueChange={(value) => onIntervalChange(value as BillingInterval)}>
          <TabsList>
            <TabsTrigger value="month">Monthly</TabsTrigger>
            <TabsTrigger value="year">Yearly</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {PLAN_CATALOG.map((plan) => {
          const isCurrent = plan.id === currentPlan && currentInterval === interval;
          const kind = planChangeKind(currentPlan, plan.id);
          const price = planPrice(plan, interval);
          const savings = yearlySavingsPercent(plan);
          const busy = pendingPlan === plan.id;

          const action: PlanAction =
            plan.id !== "free" && trialAvailable && currentPlan === "free"
              ? "trial"
              : currentPlan === "free"
                ? "checkout"
                : "change";

          const label = isCurrent
            ? "Current plan"
            : action === "trial"
              ? `Start ${plan.trialDays}-day trial`
              : kind === "downgrade"
                ? `Downgrade to ${plan.name}`
                : kind === "same"
                  ? `Switch to ${interval === "year" ? "yearly" : "monthly"}`
                  : `Upgrade to ${plan.name}`;

          return (
            <Card
              key={plan.id}
              className={plan.highlight ? "border-primary/50 shadow-sm" : undefined}
            >
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2">
                    {plan.name}
                    {plan.highlight ? (
                      <Sparkles className="size-4 text-primary" aria-hidden="true" />
                    ) : null}
                  </CardTitle>
                  {isCurrent ? <Badge>Current</Badge> : null}
                </div>
                <CardDescription>{plan.tagline}</CardDescription>
                <div className="pt-1">
                  <p className="font-display text-3xl font-bold text-foreground">
                    {price === 0 ? "Free" : formatMoney(price, plan.currency)}
                    {price > 0 ? (
                      <span className="text-sm font-normal text-muted-foreground">
                        {" "}
                        / {interval === "year" ? "year" : "month"}
                      </span>
                    ) : null}
                  </p>
                  {price > 0 && interval === "year" ? (
                    <p className="text-xs text-muted-foreground">
                      {formatMoney(
                        Math.round(monthlyEquivalent(plan, interval) * 100) / 100,
                        plan.currency,
                      )}{" "}
                      / month{savings > 0 ? ` · save ${savings}%` : ""}
                    </p>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  className="w-full"
                  variant={plan.highlight ? "default" : "outline"}
                  disabled={isCurrent || disabled || busy}
                  onClick={() => onSelect(plan.id, action)}
                >
                  {busy ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : null}
                  {label}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
