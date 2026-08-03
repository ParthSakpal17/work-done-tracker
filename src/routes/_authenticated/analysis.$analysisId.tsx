import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { AnalysisReportView } from "@/components/analysis/analysis-report-view";
import { CardsSkeleton, ErrorState } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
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

function AnalysisPage() {
  const { analysisId } = Route.useParams();
  const analysis = useQuery(analysisQuery(analysisId));

  const report = useMutation({
    mutationFn: () => getAnalysisReport({ data: { id: analysisId } }),
    onSuccess: (file) => {
      downloadBase64(file.base64, file.fileName);
      toast.success("Report downloaded");
    },
    onError: (error) =>
      toast.error("Couldn't build the report", { description: errorMessage(error) }),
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
      <AnalysisReportView analysis={data} />
    </PageShell>
  );
}
