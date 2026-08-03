import { ScoreBar } from "@/components/score";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { scoreDimensions, type ScoreDimension } from "@/lib/analysis/scorecard";
import type { AnalysisRecord } from "@/lib/dto";

/** Renders one group of scorecard dimensions as labelled bars. */
export function ScorecardGrid({
  analysis,
  group,
  title,
  description,
}: {
  analysis: AnalysisRecord;
  group: ScoreDimension["group"];
  title: string;
  description: string;
}) {
  const dimensions = scoreDimensions(analysis, group);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        {dimensions.map((dimension) => (
          <div key={dimension.key}>
            <ScoreBar label={dimension.label} score={dimension.score} />
            <p className="mt-1 text-xs text-muted-foreground">{dimension.help}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
