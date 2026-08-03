import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { History, LayoutGrid, ListOrdered, MousePointerClick, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState, ErrorState, ListSkeleton } from "@/components/data-states";
import { HistoryCompare } from "@/components/history/history-compare";
import { HistoryFilters } from "@/components/history/history-filters";
import { HistoryGrid } from "@/components/history/history-grid";
import { HistoryPagination } from "@/components/history/history-pagination";
import { HistorySearch } from "@/components/history/history-search";
import { HistoryTimeline } from "@/components/history/history-timeline";
import { HistoryToolbar } from "@/components/history/history-toolbar";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useHistory } from "@/hooks/use-history";
import type { AnalysisRecord } from "@/lib/dto";
import { jobOptionsQuery, resumeOptionsQuery } from "@/lib/queries";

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
  const history = useHistory();
  const resumes = useQuery(resumeOptionsQuery);
  const jobs = useQuery(jobOptionsQuery);
  const [compareOpen, setCompareOpen] = useState(false);

  const busy =
    history.remove.isPending ||
    history.removeMany.isPending ||
    history.duplicate.isPending ||
    history.rerun.isPending ||
    history.exportSelection.isPending ||
    history.downloadSelection.isPending ||
    history.downloadOne.isPending;

  const actions = useMemo(
    () => ({
      onToggleFavorite: (record: AnalysisRecord) =>
        history.favorite.mutate({ id: record.id, isFavorite: !record.isFavorite }),
      onRerun: (record: AnalysisRecord) => history.rerun.mutate(record.id),
      onDuplicate: (record: AnalysisRecord) => history.duplicate.mutate(record.id),
      onDownload: (record: AnalysisRecord) => history.downloadOne.mutate(record),
      onDelete: (record: AnalysisRecord) => history.remove.mutate(record.id),
      busy,
    }),
    [history, busy],
  );

  /** Comparison pair, always oldest first so deltas read as progress. */
  const pair = useMemo(() => {
    const picked = history.items.filter((item) => history.selected.includes(item.id));
    if (picked.length !== 2) return { baseline: null, candidate: null };
    const sorted = [...picked].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return { baseline: sorted[0] ?? null, candidate: sorted[1] ?? null };
  }, [history.items, history.selected]);

  const showLoadMore = history.paging === "scroll";
  const listProps = {
    items: history.items,
    selected: history.selected,
    onSelect: history.toggleSelected,
    actions,
    ...(showLoadMore
      ? {
          hasNextPage: history.hasNextPage,
          isFetchingNextPage: history.isFetchingNextPage,
          onLoadMore: () => void history.fetchNextPage(),
        }
      : {}),
  };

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
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <HistorySearch
            value={history.query.search}
            onChange={(search) => history.update({ search })}
          />

          <div className="flex items-center gap-2">
            <ToggleGroup
              type="single"
              value={history.view}
              onValueChange={(value) => {
                if (value === "timeline" || value === "grid") history.setView(value);
              }}
              variant="outline"
              aria-label="Layout"
            >
              <ToggleGroupItem value="timeline" aria-label="Timeline view">
                <ListOrdered className="size-4" aria-hidden="true" />
              </ToggleGroupItem>
              <ToggleGroupItem value="grid" aria-label="Grid view">
                <LayoutGrid className="size-4" aria-hidden="true" />
              </ToggleGroupItem>
            </ToggleGroup>

            <Button
              variant="outline"
              onClick={() => history.setPaging(history.paging === "pages" ? "scroll" : "pages")}
            >
              <MousePointerClick className="size-4" aria-hidden="true" />
              {history.paging === "pages" ? "Infinite scroll" : "Paged"}
            </Button>
          </div>
        </div>

        <HistoryFilters
          query={history.query}
          resumes={resumes.data?.items ?? []}
          jobs={jobs.data?.items ?? []}
          onChange={history.update}
          onReset={history.reset}
          showReset={history.hasFilters}
        />

        <HistoryToolbar
          count={history.selected.length}
          canCompare={history.selected.length === 2}
          busy={busy}
          onCompare={() => setCompareOpen(true)}
          onExport={() => history.exportSelection.mutate(history.selected)}
          onDownload={() => history.downloadSelection.mutate(history.selected)}
          onDelete={() => history.removeMany.mutate(history.selected)}
          onSelectAll={history.selectAllVisible}
          onClear={history.clearSelection}
        />

        {history.isPending ? (
          <ListSkeleton rows={5} />
        ) : history.isError ? (
          <ErrorState error={history.error} onRetry={history.refetch} />
        ) : history.items.length === 0 ? (
          history.hasFilters ? (
            <EmptyState
              title="No matches"
              description="No analysis matches these filters yet."
              action={
                <Button variant="outline" onClick={history.reset}>
                  Clear filters
                </Button>
              }
            />
          ) : (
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
          )
        ) : (
          <div className="space-y-4" aria-busy={history.isFetching}>
            {history.view === "timeline" ? (
              <HistoryTimeline {...listProps} />
            ) : (
              <HistoryGrid {...listProps} />
            )}

            {history.paging === "pages" ? (
              <HistoryPagination
                page={history.query.page}
                pageCount={history.pageCount}
                total={history.total}
                onChange={(page) => history.update({ page })}
              />
            ) : null}
          </div>
        )}
      </div>

      <HistoryCompare
        open={compareOpen}
        onOpenChange={setCompareOpen}
        baseline={pair.baseline}
        candidate={pair.candidate}
      />
    </PageShell>
  );
}
