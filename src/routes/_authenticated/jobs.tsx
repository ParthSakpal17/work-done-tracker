import { createFileRoute } from "@tanstack/react-router";
import { Briefcase, LayoutGrid, List as ListIcon, Plus } from "lucide-react";
import { useMemo, useState } from "react";

import { CardsSkeleton, EmptyState, ErrorState } from "@/components/data-states";
import type { JobActionHandlers } from "@/components/jobs/job-actions";
import { JobCard } from "@/components/jobs/job-card";
import { JobDetail } from "@/components/jobs/job-detail";
import { JobFilters, JobSearch } from "@/components/jobs/job-filters";
import { JobForm } from "@/components/jobs/job-form";
import { JobList } from "@/components/jobs/job-list";
import { JobVersionHistory } from "@/components/jobs/job-version-history";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  useAnalyzeJobDraft,
  useCreateJob,
  useDeleteJob,
  useDuplicateJob,
  useEnrichJob,
  useJobVersions,
  useJobs,
  useToggleJobArchived,
  useToggleJobFavorite,
  useUpdateJob,
} from "@/hooks/use-jobs";
import type { JobRecord } from "@/lib/dto";
import type { JobInsights } from "@/lib/schemas";

const TITLE = "Job descriptions — ResumeRank AI";
const DESCRIPTION =
  "Store the roles you're targeting, extract keywords and skills with AI, and keep a version history of every edit.";

export const Route = createFileRoute("/_authenticated/jobs")({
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
  component: JobsPage,
  pendingComponent: () => (
    <PageShell title="Job descriptions" description={DESCRIPTION}>
      <CardsSkeleton count={6} />
    </PageShell>
  ),
  errorComponent: ({ error }) => (
    <PageShell title="Job descriptions" description={DESCRIPTION}>
      <ErrorState error={error} />
    </PageShell>
  ),
});

function JobsPage() {
  const [view, setView] = useState<"gallery" | "list">("gallery");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<JobRecord | null>(null);
  const [viewing, setViewing] = useState<JobRecord | null>(null);
  const [historyFor, setHistoryFor] = useState<JobRecord | null>(null);
  const [insights, setInsights] = useState<JobInsights | null>(null);

  const {
    query,
    setSearch,
    setEmploymentType,
    setExperienceLevel,
    setStatus,
    setFavoritesOnly,
    setSort,
    setPage,
    reset,
    isFiltered,
    result,
  } = useJobs();

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setInsights(null);
  };

  const create = useCreateJob(closeForm);
  const update = useUpdateJob(closeForm);
  const remove = useDeleteJob();
  const duplicate = useDuplicateJob();
  const favorite = useToggleJobFavorite();
  const archive = useToggleJobArchived();
  const enrich = useEnrichJob();
  const analyze = useAnalyzeJobDraft(setInsights);
  const versions = useJobVersions(historyFor?.id ?? null);

  const handlers: JobActionHandlers = useMemo(
    () => ({
      onView: (job) => setViewing(job),
      onEdit: (job) => {
        setViewing(null);
        setEditing(job);
        setInsights(null);
        setFormOpen(true);
      },
      onDelete: (job) => remove.mutate(job.id),
      onDuplicate: (job) => duplicate.mutate(job.id),
      onToggleFavorite: (job) => favorite.mutate({ id: job.id, value: !job.isFavorite }),
      onToggleArchive: (job) => archive.mutate({ id: job.id, value: !job.isArchived }),
      onEnrich: (job) => enrich.mutate(job.id),
      onHistory: (job) => setHistoryFor(job),
      busyId: duplicate.isPending || enrich.isPending ? (enrich.variables ?? null) : null,
    }),
    [remove, duplicate, favorite, archive, enrich],
  );

  const data = result.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / query.pageSize)) : 1;

  const actions = (
    <Button
      onClick={() => {
        setEditing(null);
        setInsights(null);
        setFormOpen(true);
      }}
    >
      <Plus className="size-4" aria-hidden="true" />
      New job
    </Button>
  );

  return (
    <PageShell title="Job descriptions" description={DESCRIPTION} actions={actions}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <JobSearch value={query.search} onChange={setSearch} />
        <div className="flex flex-wrap items-center gap-2">
          <JobFilters
            query={query}
            onEmploymentTypeChange={setEmploymentType}
            onExperienceLevelChange={setExperienceLevel}
            onStatusChange={setStatus}
            onFavoritesChange={setFavoritesOnly}
            onSortChange={setSort}
            onReset={reset}
            showReset={isFiltered}
          />
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(value) => value && setView(value as "gallery" | "list")}
            variant="outline"
          >
            <ToggleGroupItem value="gallery" aria-label="Gallery view">
              <LayoutGrid className="size-4" aria-hidden="true" />
            </ToggleGroupItem>
            <ToggleGroupItem value="list" aria-label="List view">
              <ListIcon className="size-4" aria-hidden="true" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      {result.isPending ? (
        <CardsSkeleton count={6} />
      ) : result.isError ? (
        <ErrorState error={result.error} onRetry={() => result.refetch()} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="size-5" aria-hidden="true" />}
          title={isFiltered ? "No matching jobs" : "No job descriptions yet"}
          description={
            isFiltered
              ? "Try a different search term or clear your filters."
              : "Add the role you're applying for, then score your resumes against it."
          }
          action={
            isFiltered ? (
              <Button onClick={reset}>Clear filters</Button>
            ) : (
              <Button
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                New job
              </Button>
            )
          }
        />
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">
            {data.total.toLocaleString()} job{data.total === 1 ? "" : "s"}
            {result.isFetching ? " · refreshing…" : ""}
          </p>

          {view === "gallery" ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.items.map((job) => (
                <JobCard key={job.id} job={job} handlers={handlers} />
              ))}
            </div>
          ) : (
            <JobList jobs={data.items} handlers={handlers} />
          )}

          {totalPages > 1 ? (
            <Pagination className="mt-6">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    aria-disabled={query.page <= 1}
                    className={query.page <= 1 ? "pointer-events-none opacity-50" : ""}
                    onClick={(event) => {
                      event.preventDefault();
                      setPage(Math.max(1, query.page - 1));
                    }}
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                  <PaginationItem key={page}>
                    <PaginationLink
                      href="#"
                      isActive={page === query.page}
                      onClick={(event) => {
                        event.preventDefault();
                        setPage(page);
                      }}
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    aria-disabled={query.page >= totalPages}
                    className={query.page >= totalPages ? "pointer-events-none opacity-50" : ""}
                    onClick={(event) => {
                      event.preventDefault();
                      setPage(Math.min(totalPages, query.page + 1));
                    }}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          ) : null}
        </>
      )}

      <JobForm
        open={formOpen}
        job={editing}
        isPending={create.isPending || update.isPending}
        isAnalyzing={analyze.isPending}
        insights={insights}
        onOpenChange={(open) => (open ? setFormOpen(true) : closeForm())}
        onAnalyze={(input) => analyze.mutate(input)}
        onSubmit={({ changeNote, ...input }) => {
          if (editing) update.mutate({ ...input, id: editing.id, changeNote });
          else create.mutate(input);
        }}
      />

      <JobDetail
        job={viewing}
        isEnriching={enrich.isPending}
        onOpenChange={(open) => !open && setViewing(null)}
        onEdit={handlers.onEdit}
        onEnrich={(job) => enrich.mutate(job.id)}
      />

      <JobVersionHistory
        open={historyFor !== null}
        jobTitle={historyFor?.title ?? ""}
        versions={versions.result.data ?? []}
        isPending={versions.result.isPending}
        isError={versions.result.isError}
        error={versions.result.error}
        restoringId={versions.restore.isPending ? versions.restore.variables.versionId : null}
        onOpenChange={(open) => !open && setHistoryFor(null)}
        onRetry={() => versions.result.refetch()}
        onRestore={(version) => {
          if (historyFor) versions.restore.mutate({ id: historyFor.id, versionId: version.id });
        }}
      />
    </PageShell>
  );
}
