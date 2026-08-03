import { Sparkles } from "lucide-react";

import { InsightList } from "@/components/analysis/weak-sections";
import { DeltaBadge } from "@/components/charts/comparison-bars";
import { ScoreRing, scoreLabel } from "@/components/score";
import { ReportSection } from "@/components/analysis/report/report-section";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { AnalysisRecord } from "@/lib/dto";
import { formatDateTime } from "@/lib/format";

/** Overview + headline ATS score. */
export function ReportOverview({
  analysis,
  previous,
  runNumber,
  runCount,
}: {
  analysis: AnalysisRecord;
  previous: AnalysisRecord | null;
  runNumber: number;
  runCount: number;
}) {
  const meta = [
    { label: "Resume", value: analysis.resumeName || "—" },
    { label: "Job", value: analysis.jobTitle || "—" },
    { label: "Analysed", value: formatDateTime(analysis.createdAt) },
    {
      label: "Engine",
      value: [analysis.provider, analysis.model].filter(Boolean).join(" · ") || "—",
    },
  ];

  return (
    <section id="overview" className="scroll-mt-24 grid gap-4 lg:grid-cols-3">
      <Card className="break-inside-avoid lg:col-span-1">
        <CardContent className="flex flex-col items-center gap-3 py-8 text-center" id="ats-score">
          <ScoreRing score={analysis.atsScore} label="ATS score" />
          <p className="font-display text-lg font-semibold">{scoreLabel(analysis.atsScore)}</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Badge variant="outline" className="font-normal">
              Run {runNumber} of {runCount}
            </Badge>
            {previous ? <DeltaBadge delta={analysis.atsScore - previous.atsScore} /> : null}
          </div>
        </CardContent>
      </Card>

      <ReportSection
        id="overview-summary"
        title="Overview"
        description={analysis.summary || "No summary was returned for this analysis."}
        icon={<Sparkles className="size-4 text-primary" aria-hidden="true" />}
        className="lg:col-span-2"
        contentClassName="space-y-5"
      >
        <dl className="grid gap-3 sm:grid-cols-2">
          {meta.map((item) => (
            <div key={item.label} className="min-w-0">
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                {item.label}
              </dt>
              <dd className="truncate text-sm font-medium text-foreground">{item.value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-semibold text-foreground">Strengths</p>
            <InsightList
              items={analysis.strengths}
              tone="positive"
              emptyLabel="No specific strengths were highlighted."
            />
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-foreground">Weaknesses</p>
            <InsightList
              items={analysis.weaknesses}
              tone="negative"
              emptyLabel="No specific weaknesses were flagged."
            />
          </div>
        </div>
      </ReportSection>
    </section>
  );
}
