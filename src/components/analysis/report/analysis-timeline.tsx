import { Link } from "@tanstack/react-router";
import { History } from "lucide-react";

import { ReportSection } from "@/components/analysis/report/report-section";
import { DeltaBadge } from "@/components/charts/comparison-bars";
import { TrendChart } from "@/components/charts/trend-chart";
import { ScoreChip } from "@/components/score";
import { Badge } from "@/components/ui/badge";
import type { AnalysisRecord } from "@/lib/dto";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Chronological runs against the same job, with the ATS trend. */
export function AnalysisTimeline({
  timeline,
  currentId,
}: {
  timeline: AnalysisRecord[];
  currentId: string;
}) {
  const ordered = [...timeline].reverse();

  return (
    <ReportSection
      id="timeline"
      title="Timeline"
      description="Every analysis run against this role, newest first."
      icon={<History className="size-4 text-primary" aria-hidden="true" />}
      contentClassName="space-y-6"
    >
      {timeline.length > 1 ? (
        <TrendChart
          series={{
            key: "ats",
            label: "ATS score over time",
            points: timeline.map((entry, index) => ({
              key: entry.id,
              label: `#${index + 1}`,
              value: entry.atsScore,
            })),
          }}
        />
      ) : null}

      <ol className="space-y-2">
        {ordered.map((entry, index) => {
          const isCurrent = entry.id === currentId;
          const older = ordered[index + 1];
          return (
            <li
              key={entry.id}
              className={cn(
                "flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3",
                isCurrent ? "border-primary/40 bg-primary/5" : "border-border",
              )}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{entry.resumeName}</p>
                <p className="text-xs text-muted-foreground">{formatDateTime(entry.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2">
                {older ? <DeltaBadge delta={entry.atsScore - older.atsScore} /> : null}
                <ScoreChip score={entry.atsScore} />
                {isCurrent ? (
                  <Badge variant="outline" className="font-normal">
                    Viewing
                  </Badge>
                ) : (
                  <Link
                    to="/analysis/$analysisId"
                    params={{ analysisId: entry.id }}
                    className="text-xs font-semibold text-primary underline-offset-4 hover:underline print:hidden"
                  >
                    Open
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </ReportSection>
  );
}
