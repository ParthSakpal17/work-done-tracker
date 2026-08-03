import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { History, Search, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { EmptyState, ErrorState, ListSkeleton } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import { ScoreChip } from "@/components/score";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { deleteAnalysis } from "@/lib/analyses.functions";
import { errorMessage, formatDateTime } from "@/lib/format";
import { analysesQuery } from "@/lib/queries";

const TITLE = "Analysis history — ResumeRank AI";
const DESCRIPTION = "Every resume and job description you've scored, newest first.";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoryPage,
  pendingComponent: () => (
    <PageShell title="History" description={DESCRIPTION}>
      <ListSkeleton rows={5} />
    </PageShell>
  ),
  errorComponent: ({ error }) => (
    <PageShell title="History" description={DESCRIPTION}>
      <ErrorState error={error} />
    </PageShell>
  ),
});

function HistoryPage() {
  const queryClient = useQueryClient();
  const analyses = useQuery(analysesQuery);
  const [term, setTerm] = useState("");

  const remove = useMutation({
    mutationFn: (id: string) => deleteAnalysis({ data: { id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["analyses"] });
      toast.success("Analysis deleted");
    },
    onError: (error) => toast.error("Couldn't delete", { description: errorMessage(error) }),
  });

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase();
    const rows = analyses.data ?? [];
    if (!needle) return rows;
    return rows.filter(
      (row) =>
        row.jobTitle.toLowerCase().includes(needle) || row.resumeName.toLowerCase().includes(needle),
    );
  }, [analyses.data, term]);

  return (
    <PageShell
      title="History"
      description={DESCRIPTION}
      actions={
        <Button asChild>
          <Link to="/analyze">
            <Sparkles className="size-4" aria-hidden="true" />
            New analysis
          </Link>
        </Button>
      }
    >
      {analyses.isPending ? (
        <ListSkeleton rows={5} />
      ) : analyses.isError ? (
        <ErrorState error={analyses.error} onRetry={() => analyses.refetch()} />
      ) : analyses.data.length === 0 ? (
        <EmptyState
          icon={<History className="size-5" aria-hidden="true" />}
          title="No analyses yet"
          description="Run your first analysis and it will show up here with its full report."
          action={
            <Button asChild>
              <Link to="/analyze">Run an analysis</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Search by job title or resume"
              className="pl-9"
              aria-label="Search analyses"
            />
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No matches" description={`Nothing matches “${term}”.`} />
          ) : (
            <div className="space-y-3">
              {filtered.map((item) => (
                <Card key={item.id} className="transition-colors hover:border-primary/40">
                  <CardContent className="flex flex-wrap items-center gap-4 py-4">
                    <Link
                      to="/analysis/$analysisId"
                      params={{ analysisId: item.id }}
                      className="min-w-0 flex-1"
                    >
                      <p className="truncate font-medium text-foreground">{item.jobTitle}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.resumeName} · {formatDateTime(item.createdAt)}
                      </p>
                    </Link>
                    <ScoreChip score={item.atsScore} />
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete analysis for ${item.jobTitle}`}
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(item.id)}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </PageShell>
  );
}
