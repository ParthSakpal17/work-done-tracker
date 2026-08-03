import { ListChecks, RotateCcw } from "lucide-react";

import { ReportSection } from "@/components/analysis/report/report-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { useImprovementChecklist } from "@/hooks/use-improvement-checklist";
import type { AnalysisRecord } from "@/lib/dto";
import { cn } from "@/lib/utils";

const priorityTone = {
  high: "bg-destructive/12 text-destructive border-destructive/25",
  medium: "bg-warning/15 text-warning border-warning/30",
  low: "bg-muted text-muted-foreground border-border",
} as const;

/** Actionable checklist built from the analysis, with locally persisted progress. */
export function ImprovementChecklist({ analysis }: { analysis: AnalysisRecord }) {
  const { items, isDone, toggle, reset, doneCount, percent } = useImprovementChecklist(analysis);

  return (
    <ReportSection
      id="checklist"
      title="Improvement checklist"
      description="Work top to bottom. Progress is saved on this device."
      icon={<ListChecks className="size-4 text-primary" aria-hidden="true" />}
      actions={
        doneCount > 0 ? (
          <Button variant="ghost" size="sm" onClick={reset}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Reset
          </Button>
        ) : null
      }
      contentClassName="space-y-4"
    >
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Nothing to fix — this analysis returned no actionable items.
        </p>
      ) : (
        <>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-foreground">
                {doneCount} of {items.length} complete
              </span>
              <span className="text-muted-foreground tabular-nums">{percent}%</span>
            </div>
            <Progress value={percent} aria-label="Checklist progress" />
          </div>

          <ul className="space-y-2">
            {items.map((item) => {
              const done = isDone(item.id);
              return (
                <li
                  key={item.id}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3 transition-colors",
                    done ? "border-success/30 bg-success/5" : "border-border",
                  )}
                >
                  <Checkbox
                    id={`check-${item.id}`}
                    checked={done}
                    onCheckedChange={() => toggle(item.id)}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor={`check-${item.id}`}
                      className={cn(
                        "flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground",
                        done && "line-through opacity-70",
                      )}
                    >
                      {item.title}
                      <Badge variant="outline" className={priorityTone[item.priority]}>
                        {item.priority}
                      </Badge>
                      <Badge variant="outline" className="font-normal text-muted-foreground">
                        {item.source}
                      </Badge>
                    </label>
                    {item.detail ? (
                      <p
                        className={cn(
                          "mt-1 text-sm leading-relaxed text-muted-foreground",
                          done && "opacity-70",
                        )}
                      >
                        {item.detail}
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </ReportSection>
  );
}
