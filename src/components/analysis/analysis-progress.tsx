import { Check, Loader2 } from "lucide-react";

import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export const ANALYSIS_PHASES = [
  { id: "extract", label: "Reading your resume", detail: "Extracting text and structure" },
  { id: "parse", label: "Parsing the job description", detail: "Pulling out requirements and keywords" },
  { id: "score", label: "Scoring the match", detail: "Keywords, skills, experience, education" },
  { id: "quality", label: "Auditing resume quality", detail: "Grammar, formatting, readability, action verbs" },
  { id: "recommend", label: "Writing recommendations", detail: "Prioritising the highest-impact fixes" },
  { id: "save", label: "Saving your report", detail: "Storing results and preparing the PDF" },
] as const;

export type AnalysisPhaseId = (typeof ANALYSIS_PHASES)[number]["id"];

/** Live progress panel for a running analysis. Presentation only. */
export function AnalysisProgress({
  phaseIndex,
  className,
}: {
  phaseIndex: number;
  className?: string;
}) {
  const percent = Math.min(
    97,
    Math.round(((phaseIndex + 0.5) / ANALYSIS_PHASES.length) * 100),
  );

  return (
    <div className={cn("space-y-5", className)} aria-live="polite">
      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <p className="font-display text-sm font-semibold">Analysing…</p>
          <span className="text-sm font-semibold tabular-nums text-primary">{percent}%</span>
        </div>
        <Progress value={percent} />
      </div>

      <ul className="space-y-3">
        {ANALYSIS_PHASES.map((phase, index) => {
          const done = index < phaseIndex;
          const active = index === phaseIndex;
          return (
            <li
              key={phase.id}
              className={cn(
                "flex items-start gap-3 rounded-xl border p-3 transition-colors",
                active ? "border-primary/40 bg-primary/5" : "border-border",
                !active && !done ? "opacity-55" : "",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                  done ? "bg-success/15 text-success" : active ? "text-primary" : "bg-muted text-muted-foreground",
                )}
              >
                {done ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : active ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <span className="size-1.5 rounded-full bg-current" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">{phase.label}</p>
                <p className="text-xs text-muted-foreground">{phase.detail}</p>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="text-xs text-muted-foreground">
        This usually takes 10-30 seconds. Keep this tab open.
      </p>
    </div>
  );
}
