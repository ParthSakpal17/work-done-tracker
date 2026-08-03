import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { AnalysisReport } from "@/components/analysis/report/analysis-report";
import { ReportToolbar } from "@/components/analysis/report/report-toolbar";
import { CardsSkeleton, EmptyState, ErrorState, ListSkeleton } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { analysisDetailQuery } from "@/lib/queries";

const DESCRIPTION = "Full ATS breakdown: matched keywords, gaps and prioritised resume fixes.";
const TITLE = "Analysis report — ResumeRank AI";

export const Route = createFileRoute("/_authenticated/analysis/$analysisId")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AnalysisPage,
  pendingComponent: () => <ReportSkeleton />,
  errorComponent: ({ error }) => (
    <PageShell title="Analysis report" description={DESCRIPTION}>
      <ErrorState error={error} />
      <BackToHistory />
    </PageShell>
  ),
});

function BackToHistory() {
  return (
    <Button asChild variant="outline" className="mt-4">
      <Link to="/history">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to history
      </Link>
    </Button>
  );
}

function ReportSkeleton() {
  return (
    <PageShell title="Analysis report" description={DESCRIPTION}>
      <div className="space-y-4">
        <CardsSkeleton count={4} />
        <ListSkeleton rows={4} />
      </div>
    </PageShell>
  );
}

function AnalysisPage() {
  const { analysisId } = Route.useParams();
  const detail = useQuery(analysisDetailQuery(analysisId));

  if (detail.isPending) return <ReportSkeleton />;

  if (detail.isError) {
    return (
      <PageShell title="Analysis report" description={DESCRIPTION}>
        <ErrorState
          title="We couldn't load this report"
          error={detail.error}
          onRetry={() => detail.refetch()}
        />
        <BackToHistory />
      </PageShell>
    );
  }

  const data = detail.data;

  if (!data?.analysis) {
    return (
      <PageShell title="Analysis report" description={DESCRIPTION}>
        <EmptyState
          title="This report is no longer available"
          description="It may have been deleted from your history."
        />
        <BackToHistory />
      </PageShell>
    );
  }

  return (
    <PageShell
      title={data.analysis.jobTitle || "Analysis report"}
      description={`${data.analysis.resumeName} · ${formatDateTime(data.analysis.createdAt)}`}
      actions={
        <>
          <Button variant="outline" asChild className="print:hidden">
            <Link to="/history">
              <ArrowLeft className="size-4" aria-hidden="true" />
              History
            </Link>
          </Button>
          <ReportToolbar detail={data} />
        </>
      }
    >
      <AnalysisReport detail={data} />
    </PageShell>
  );
}
