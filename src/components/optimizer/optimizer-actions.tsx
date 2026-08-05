import { Loader2, Sparkles } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { OPTIMIZER_ACTION_LIST } from "@/lib/optimizer/actions";
import type { OptimizerActionId } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const VARIANT_CHOICES = [1, 2, 3] as const;

/**
 * The optimizer control panel: pick an action, how many versions to generate
 * and optional extra instructions. Purely presentational.
 */
export function OptimizerActions({
  disabled,
  pendingAction,
  onRun,
}: {
  disabled: boolean;
  pendingAction: OptimizerActionId | null;
  onRun: (input: { action: OptimizerActionId; variants: number; instructions: string }) => void;
}) {
  const [variants, setVariants] = useState<number>(1);
  const [instructions, setInstructions] = useState("");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Optimize</CardTitle>
        <CardDescription>
          Each run is tracked as a new version — nothing is ever overwritten.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Versions per run</Label>
          <div className="flex gap-2">
            {VARIANT_CHOICES.map((count) => (
              <Button
                key={count}
                type="button"
                size="sm"
                variant={variants === count ? "default" : "outline"}
                onClick={() => setVariants(count)}
              >
                {count}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="optimizer-instructions">Extra instructions (optional)</Label>
          <Textarea
            id="optimizer-instructions"
            rows={3}
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
            placeholder="e.g. keep it to one page, emphasise leadership…"
          />
        </div>

        <ul className="grid gap-2">
          {OPTIMIZER_ACTION_LIST.map((action) => {
            const isPending = pendingAction === action.id;
            return (
              <li key={action.id}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRun({ action: action.id, variants, instructions })}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border border-border p-3 text-left transition-colors",
                    "hover:bg-accent/40 disabled:cursor-not-allowed disabled:opacity-60",
                    isPending && "border-primary bg-primary/5",
                  )}
                >
                  {isPending ? (
                    <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
                  ) : (
                    <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  )}
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{action.label}</span>
                    <span className="block text-xs text-muted-foreground">{action.description}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
