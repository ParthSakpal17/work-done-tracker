import { Link } from "@tanstack/react-router";

import { ComparisonBars, type ComparisonRow } from "@/components/charts/comparison-bars";
import { ScoreChip } from "@/components/score";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SCORE_DIMENSIONS } from "@/lib/analysis/scorecard";
import type { AnalysisRecord } from "@/lib/dto";
import { formatDateTime } from "@/lib/format";

/** Side-by-side comparison of two selected runs. */
export function HistoryCompare({
  open,
  onOpenChange,
  baseline,
  candidate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  baseline: AnalysisRecord | null;
  candidate: AnalysisRecord | null;
}) {
  const rows: ComparisonRow[] =
    baseline && candidate
      ? [
          {
            key: "ats",
            label: "Overall ATS score",
            current: candidate.atsScore,
            previous: baseline.atsScore,
          },
          ...SCORE_DIMENSIONS.map((dimension) => ({
            key: dimension.key,
            label: dimension.label,
            current: dimension.select(candidate),
            previous: dimension.select(baseline),
          })),
        ]
      : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Compare analyses</DialogTitle>
          <DialogDescription>
            Older run on the left of each bar, newer run in bold.
          </DialogDescription>
        </DialogHeader>

        {baseline && candidate ? (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              {[baseline, candidate].map((record, index) => (
                <div key={record.id} className="rounded-lg border border-border p-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {index === 0 ? "Baseline" : "Comparison"}
                  </p>
                  <p className="mt-1 truncate font-medium text-foreground">{record.jobTitle}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {record.resumeName} · {formatDateTime(record.createdAt)}
                  </p>
                  <ScoreChip score={record.atsScore} className="mt-2" />
                </div>
              ))}
            </div>

            <ComparisonBars rows={rows} />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Select exactly two analyses to compare.</p>
        )}

        <DialogFooter className="gap-2 sm:justify-between">
          {candidate ? (
            <Button variant="outline" asChild>
              <Link to="/analysis/$analysisId" params={{ analysisId: candidate.id }}>
                Open full report
              </Link>
            </Button>
          ) : null}
          <Button onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
