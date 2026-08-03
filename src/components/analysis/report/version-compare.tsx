import { GitCompareArrows } from "lucide-react";

import { ReportSection } from "@/components/analysis/report/report-section";
import { TERM_TONE, TermList } from "@/components/analysis/term-list";
import { ComparisonBars, DeltaBadge } from "@/components/charts/comparison-bars";
import { EmptyState } from "@/components/data-states";
import { SCORE_DIMENSIONS } from "@/lib/analysis/scorecard";
import type { AnalysisRecord } from "@/lib/dto";
import { formatDateTime } from "@/lib/format";

function difference(current: string[], previous: string[]) {
  const before = new Set(previous.map((item) => item.toLowerCase()));
  return current.filter((item) => !before.has(item.toLowerCase()));
}

/** Side-by-side comparison against the previous run for the same role. */
export function VersionCompare({
  analysis,
  previous,
}: {
  analysis: AnalysisRecord;
  previous: AnalysisRecord | null;
}) {
  if (!previous) {
    return (
      <ReportSection
        id="compare"
        title="Compare with previous version"
        description="Run this job again after editing your resume to see the delta."
        icon={<GitCompareArrows className="size-4 text-primary" aria-hidden="true" />}
      >
        <EmptyState
          title="No earlier run to compare"
          description="This is the first analysis for this role. Your next run will be compared against it automatically."
        />
      </ReportSection>
    );
  }

  const rows = [
    { key: "ats", label: "ATS score", current: analysis.atsScore, previous: previous.atsScore },
    ...SCORE_DIMENSIONS.map((dimension) => ({
      key: dimension.key,
      label: dimension.label,
      current: dimension.select(analysis),
      previous: dimension.select(previous),
    })),
  ];

  const resolved = difference(previous.missingKeywords, analysis.missingKeywords);
  const introduced = difference(analysis.missingKeywords, previous.missingKeywords);

  return (
    <ReportSection
      id="compare"
      title="Compare with previous version"
      description={`Against the run from ${formatDateTime(previous.createdAt)} (${previous.resumeName}).`}
      icon={<GitCompareArrows className="size-4 text-primary" aria-hidden="true" />}
      actions={<DeltaBadge delta={analysis.atsScore - previous.atsScore} />}
      contentClassName="space-y-6"
    >
      <ComparisonBars rows={rows} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-semibold text-foreground">Gaps you closed</p>
          <TermList
            terms={resolved}
            tone={TERM_TONE.matched}
            emptyLabel="No previously missing keywords were added."
          />
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold text-foreground">New gaps</p>
          <TermList
            terms={introduced}
            tone={TERM_TONE.missing}
            emptyLabel="No new keyword gaps appeared."
          />
        </div>
      </div>
    </ReportSection>
  );
}
