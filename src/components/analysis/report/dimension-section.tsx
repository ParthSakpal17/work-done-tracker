import type { ReactNode } from "react";

import { ReportSection } from "@/components/analysis/report/report-section";
import { ScoreBar, ScoreChip } from "@/components/score";
import { SCORE_DIMENSIONS } from "@/lib/analysis/scorecard";
import type { AnalysisRecord } from "@/lib/dto";

/**
 * Generic report block for one or more score dimensions. Every dimension
 * section (keywords, skills, experience, education, formatting, grammar) is
 * built from this so the layout is defined once.
 */
export function DimensionSection({
  id,
  title,
  description,
  analysis,
  dimensionKeys,
  icon,
  children,
}: {
  id: string;
  title: string;
  description: string;
  analysis: AnalysisRecord;
  dimensionKeys: string[];
  icon?: ReactNode;
  children?: ReactNode;
}) {
  const dimensions = dimensionKeys.flatMap((key) => {
    const dimension = SCORE_DIMENSIONS.find((item) => item.key === key);
    return dimension
      ? [{ key, label: dimension.label, help: dimension.help, score: dimension.select(analysis) }]
      : [];
  });

  const headline = dimensions[0];

  return (
    <ReportSection
      id={id}
      title={title}
      description={description}
      icon={icon}
      actions={headline ? <ScoreChip score={headline.score} /> : null}
      contentClassName="space-y-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {dimensions.map((dimension) => (
          <div key={dimension.key}>
            <ScoreBar label={dimension.label} score={dimension.score} />
            <p className="mt-1 text-xs text-muted-foreground">{dimension.help}</p>
          </div>
        ))}
      </div>
      {children}
    </ReportSection>
  );
}
