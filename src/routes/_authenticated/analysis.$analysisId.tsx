import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { CardsSkeleton, ErrorState } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import { ScoreBar, ScoreRing, scoreLabel } from "@/components/score";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAnalysisReport } from "@/lib/analyses.functions";
import { downloadBase64, errorMessage, formatDateTime } from "@/lib/format";
import { analysisQuery } from "@/lib/queries";

const DESCRIPTION = "Full ATS breakdown: matched keywords, gaps and prioritised resume fixes.";

export const Route = createFileRoute("/_authenticated/analysis/$analysisId")({
  head: () => ({
    meta: [
      { title: "Analysis report — ResumeRank AI" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Analysis report — ResumeRank AI" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AnalysisPage,
  pendingComponent: () => (
    <PageShell title="Analysis report" description={DESCRIPTION}>
      <CardsSkeleton count={4} />
    </PageShell>
  ),
  errorComponent: ({ error }) => (
    <PageShell title="Analysis report" description={DESCRIPTION}>
      <ErrorState error={error} />
    </PageShell>
  ),
});

const priorityVariant: Record<string, string> = {
  high: "bg-destructive/12 text-destructive border-destructive/25",
  medium: "bg-warning/15 text-warning border-warning/30",
  low: "bg-muted text-muted-foreground border-border",
};

function AnalysisPage() {
  const { analysisId } = Route.useParams();
  const analysis = useQuery(analysisQuery(analysisId));

  const report = useMutation({
    mutationFn: () => getAnalysisReport({ data: { id: analysisId } }),
    onSuccess: (file) => {
      downloadBase64(file.base64, file.fileName);
      toast.success("Report downloaded");
    },
    onError: (error) => toast.error("Couldn't build the report", { description: errorMessage(error) }),
  });

  if (analysis.isPending) {
    return (
      <PageShell title="Analysis report" description={DESCRIPTION}>
        <CardsSkeleton count={4} />
      </PageShell>
    );
  }

  if (analysis.isError) {
    return (
      <PageShell title="Analysis report" description={DESCRIPTION}>
        <ErrorState
          title="We couldn't load this report"
          error={analysis.error}
          onRetry={() => analysis.refetch()}
        />
        <Button asChild variant="outline" className="mt-4">
          <Link to="/history">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to history
          </Link>
        </Button>
      </PageShell>
    );
  }

  const data = analysis.data;

  return (
    <PageShell
      title={data.jobTitle}
      description={`${data.resumeName} · ${formatDateTime(data.createdAt)}`}
      actions={
        <>
          <Button variant="outline" asChild>
            <Link to="/history">
              <ArrowLeft className="size-4" aria-hidden="true" />
              History
            </Link>
          </Button>
          <Button onClick={() => report.mutate()} disabled={report.isPending}>
            {report.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="size-4" aria-hidden="true" />
            )}
            {report.isPending ? "Preparing…" : "Download PDF"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent className="flex flex-col items-center gap-3 py-8">
            <ScoreRing score={data.atsScore} label="ATS score" />
            <p className="font-display text-lg font-semibold">{scoreLabel(data.atsScore)}</p>
            <p className="text-xs text-muted-foreground">Model: {data.model || "—"}</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Score breakdown</CardTitle>
            <CardDescription>{data.summary}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ScoreBar label="Keywords" score={data.keywordScore} />
            <ScoreBar label="Skills" score={data.skillsScore} />
            <ScoreBar label="Experience" score={data.experienceScore} />
            <ScoreBar label="Education" score={data.educationScore} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <KeywordCard
          title="Matched keywords"
          description="Terms from the posting that appear in your resume."
          keywords={data.matchedKeywords}
          tone="bg-success/12 text-success border-success/25"
          emptyLabel="No matched keywords were found."
        />
        <KeywordCard
          title="Missing keywords"
          description="Add these where they are genuinely true for you."
          keywords={data.missingKeywords}
          tone="bg-destructive/10 text-destructive border-destructive/25"
          emptyLabel="Nothing important is missing. Nice."
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Recommended fixes</CardTitle>
          <CardDescription>Highest impact first.</CardDescription>
        </CardHeader>
        <CardContent>
          {data.suggestions.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No suggestions were returned for this analysis.
            </p>
          ) : (
            <ol className="space-y-4">
              {data.suggestions.map((suggestion, index) => (
                <li key={`${suggestion.title}-${index}`} className="surface-panel p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-semibold text-foreground">
                      {suggestion.title}
                    </span>
                    <Badge variant="outline" className={priorityVariant[suggestion.priority]}>
                      {suggestion.priority}
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {suggestion.detail}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </PageShell>
  );
}

function KeywordCard({
  title,
  description,
  keywords,
  tone,
  emptyLabel,
}: {
  title: string;
  description: string;
  keywords: string[];
  tone: string;
  emptyLabel: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {keywords.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">{emptyLabel}</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {keywords.map((keyword) => (
              <li
                key={keyword}
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone}`}
              >
                {keyword}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
