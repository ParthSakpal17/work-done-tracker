import { BarChart3 } from "lucide-react";

import { ReportSection } from "@/components/analysis/report/report-section";
import { RadarChart } from "@/components/charts/radar-chart";
import { ScoreBar } from "@/components/score";
import { scoreDimensions } from "@/lib/analysis/scorecard";
import type { AnalysisRecord } from "@/lib/dto";

/** Charts section: match radar plus the full quality breakdown. */
export function ReportCharts({ analysis }: { analysis: AnalysisRecord }) {
  const match = scoreDimensions(analysis, "match");
  const quality = scoreDimensions(analysis, "quality");

  return (
    <ReportSection
      id="charts"
      title="Charts"
      description="The full scorecard at a glance — match profile and resume quality."
      icon={<BarChart3 className="size-4 text-primary" aria-hidden="true" />}
      contentClassName="grid gap-8 lg:grid-cols-[minmax(0,340px)_1fr] lg:items-center"
    >
      <div className="flex justify-center">
        <RadarChart
          title="Match profile"
          data={match.map((dimension) => ({
            key: dimension.key,
            label: dimension.label,
            value: dimension.score,
          }))}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {quality.map((dimension) => (
          <ScoreBar key={dimension.key} label={dimension.label} score={dimension.score} />
        ))}
      </div>
    </ReportSection>
  );
}
