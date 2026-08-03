import { CalendarClock, Coins, Gauge, RefreshCw, XCircle } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import type { CreditsState, PlanState, SubscriptionRecord } from "@/lib/dto";
import { formatDate, formatMoney } from "@/lib/format";
import { planById } from "@/lib/payments/plans";

/** Current subscription state plus cancel / resume affordances. */
export function SubscriptionCard({
  subscription,
  onCancel,
  onResume,
  disabled,
}: {
  subscription: SubscriptionRecord;
  onCancel: (input: { atPeriodEnd: boolean; reason: string }) => void;
  onResume: () => void;
  disabled?: boolean;
}) {
  const plan = planById(subscription.plan);
  const scheduled = subscription.cancelAtPeriodEnd || subscription.pendingPlan;

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle>{plan.name} plan</CardTitle>
          <CardDescription>
            {subscription.amount > 0
              ? `${formatMoney(subscription.amount, subscription.currency)} per ${subscription.interval}`
              : "No charge on this plan"}
          </CardDescription>
        </div>
        <Badge variant="outline" className="capitalize">
          {subscription.status}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Renews</dt>
            <dd className="font-medium">
              {subscription.currentPeriodEnd
                ? formatDate(subscription.currentPeriodEnd)
                : "Resets monthly"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Trial ends</dt>
            <dd className="font-medium">
              {subscription.trialEnd ? formatDate(subscription.trialEnd) : "—"}
            </dd>
          </div>
        </dl>

        {scheduled ? (
          <p className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm">
            {subscription.cancelAtPeriodEnd
              ? "Your subscription ends at the end of the current period."
              : `Scheduled change to the ${planById(subscription.pendingPlan ?? "free").name} plan at period end.`}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {scheduled ? (
            <Button variant="outline" onClick={onResume} disabled={disabled}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Keep my subscription
            </Button>
          ) : subscription.plan !== "free" ? (
            <CancelDialog onConfirm={onCancel} disabled={disabled ?? false} />
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function CancelDialog({
  onConfirm,
  disabled,
}: {
  onConfirm: (input: { atPeriodEnd: boolean; reason: string }) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" disabled={disabled}>
          <XCircle className="size-4" aria-hidden="true" />
          Cancel subscription
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel subscription</DialogTitle>
          <DialogDescription>
            You keep full access until the end of the current billing period.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="cancel-reason">Reason (optional)</Label>
          <Textarea
            id="cancel-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Tell us what didn't work"
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Keep plan
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              onConfirm({ atPeriodEnd: true, reason });
              setOpen(false);
            }}
          >
            Cancel at period end
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Monthly analysis usage against the plan allowance. */
export function UsageCard({ usage }: { usage: PlanState }) {
  const percent = usage.limit === null ? 0 : Math.min(100, (usage.analysesUsed / usage.limit) * 100);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gauge className="size-4 text-primary" aria-hidden="true" />
          Usage this period
        </CardTitle>
        <CardDescription>
          {usage.limit === null
            ? `${usage.analysesUsed} analyses run — unlimited on your plan.`
            : `${usage.analysesUsed} of ${usage.limit} analyses used.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {usage.limit === null ? null : <Progress value={percent} />}
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarClock className="size-4" aria-hidden="true" />
          Period started {formatDate(usage.periodStart)}
        </p>
      </CardContent>
    </Card>
  );
}

/** Credit balance plus top-up options. */
export function CreditsCard({
  credits,
  currency,
  onTopUp,
  disabled,
}: {
  credits: CreditsState;
  currency: string;
  onTopUp: (credits: number) => void;
  disabled?: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Coins className="size-4 text-primary" aria-hidden="true" />
          Credits
        </CardTitle>
        <CardDescription>
          {credits.balance} available · {credits.granted} granted · {credits.used} used
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="font-display text-3xl font-bold">{credits.balance}</p>
        <div className="flex flex-wrap gap-2">
          {[10, 25, 100].map((amount) => (
            <Button
              key={amount}
              size="sm"
              variant="outline"
              disabled={disabled}
              onClick={() => onTopUp(amount)}
            >
              Add {amount}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Top-ups are billed in {currency} through your active payment provider.
        </p>
      </CardContent>
    </Card>
  );
}
