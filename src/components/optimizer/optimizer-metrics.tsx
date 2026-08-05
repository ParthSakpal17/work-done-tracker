import { ArrowDown, ArrowUp, Minus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { OptimizationMetrics } from "@/lib/dto";
import { cn } from "@/lib/utils";

type Metric = {
  label: string;
  value: number;
  previous?: number | undefined;
  suffix?: string | undefined;
  /** Whether a higher number is an improvement. */
  higherIsBetter: boolean;
};


function Delta({ value, higherIsBetter }: { value: number; higherIsBetter: boolean }) {
  if (Math.abs(value) < 0.005) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
        <Minus className="size-3" aria-hidden="true" />
        0
      </span>
    );
  }
  const improved = higherIsBetter ? value > 0 : value < 0;
  const Icon = value > 0 ? ArrowUp : ArrowDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs font-medium",
        improved ? "text-success" : "text-destructive",
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {Math.abs(Number(value.toFixed(2)))}
    </span>
  );
}

/** Live quality readout for the current revision, with deltas vs the original. */
export function OptimizerMetrics({
  current,
  base,
}: {
  current: OptimizationMetrics;
  base?: OptimizationMetrics | null;
}) {
  const metrics: Metric[] = [
    { label: "Optimization score", value: current.optimizationScore, previous: base?.optimizationScore, higherIsBetter: true },
    { label: "Keyword coverage", value: current.keywordCoverage, previous: base?.keywordCoverage, suffix: "%", higherIsBetter: true },
    { label: "Keyword density", value: current.keywordDensity, previous: base?.keywordDensity, suffix: "%", higherIsBetter: true },
    { label: "Readability", value: current.readabilityScore, previous: base?.readabilityScore, higherIsBetter: true },
    { label: "Action verbs", value: current.actionVerbScore, previous: base?.actionVerbScore, higherIsBetter: true },
    { label: "ATS formatting", value: current.formattingScore, previous: base?.formattingScore, higherIsBetter: true },
    { label: "Weak phrases", value: current.weakPhraseCount, previous: base?.weakPhraseCount, higherIsBetter: false },
    { label: "Words", value: current.wordCount, previous: base?.wordCount, higherIsBetter: true },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {metrics.map((metric) => (
        <Card key={metric.label}>
          <CardContent className="space-y-1 py-4">
            <p className="text-xs text-muted-foreground">{metric.label}</p>
            <p className="font-display text-xl font-bold text-foreground">
              {metric.value}
              {metric.suffix ?? ""}
            </p>
            {typeof metric.previous === "number" ? (
              <Delta value={metric.value - metric.previous} higherIsBetter={metric.higherIsBetter} />
            ) : null}
          </CardContent>
        </Card>
      ))}

      {current.missingKeywords.length > 0 ? (
        <Card className="sm:col-span-2 lg:col-span-4">
          <CardContent className="space-y-2 py-4">
            <p className="text-xs text-muted-foreground">
              Still missing {current.missingKeywords.length} target keyword
              {current.missingKeywords.length === 1 ? "" : "s"}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {current.missingKeywords.slice(0, 24).map((keyword) => (
                <Badge key={keyword} variant="outline" className="text-xs font-normal">
                  {keyword}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
