import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { FileText, LayoutGrid, List as ListIcon, Loader2, Upload } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { CardsSkeleton, EmptyState, ErrorState } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import type { ResumeActionHandlers } from "@/components/resumes/resume-actions";
import { ResumeCard } from "@/components/resumes/resume-card";
import { ResumeFilters } from "@/components/resumes/resume-filters";
import { ResumeList } from "@/components/resumes/resume-list";
import { ResumePreview } from "@/components/resumes/resume-preview";
import { ResumeRenameDialog } from "@/components/resumes/resume-rename-dialog";
import { ResumeSearch } from "@/components/resumes/resume-search";
import { ResumeUpload } from "@/components/resumes/resume-upload";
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
  useDeleteResume,
  useDuplicateResume,
  useRenameResume,
  useReplaceResume,
  useResumePreview,
  useResumes,
  useToggleResumeFavorite,
  useUploadResume,
} from "@/hooks/use-resumes";
import type { ResumeRecord } from "@/lib/dto";
import { errorMessage } from "@/lib/format";
import { createResumeDownloadUrl } from "@/lib/resumes.functions";
import { ACCEPTED_RESUME_EXTENSIONS } from "@/lib/services/upload.service";

const TITLE = "Resume library — ResumeRank AI";
const DESCRIPTION = "Upload, organise and preview your resumes. Files stay private to your account.";

export const Route = createFileRoute("/_authenticated/resumes")({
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
  component: ResumesPage,
  pendingComponent: () => (
    <PageShell title="Resume library" description={DESCRIPTION}>
      <CardsSkeleton count={6} />
    </PageShell>
  ),
  errorComponent: ({ error }) => (
    <PageShell title="Resume library" description={DESCRIPTION}>
      <ErrorState error={error} />
    </PageShell>
  ),
});

function ResumesPage() {
  const [view, setView] = useState<"gallery" | "list">("gallery");
  const [renaming, setRenaming] = useState<ResumeRecord | null>(null);
  const uploadInput = useRef<HTMLInputElement>(null);

  const { query, setSearch, setFileType, setFavoritesOnly, setSort, setPage, reset, isFiltered, result } =
    useResumes();

  const upload = useUploadResume();
  const replace = useReplaceResume();
  const remove = useDeleteResume();
  const rename = useRenameResume();
  const favorite = useToggleResumeFavorite();
  const duplicate = useDuplicateResume();
  const preview = useResumePreview();

  const download = useMutation({
    mutationFn: (id: string) => createResumeDownloadUrl({ data: { id } }),
    onSuccess: ({ url }) => window.open(url, "_blank", "noopener,noreferrer"),
    onError: (error) => toast.error("Couldn't create a link", { description: errorMessage(error) }),
  });

  const handlers: ResumeActionHandlers = useMemo(
    () => ({
      onPreview: (resume) => preview.open(resume.id),
      onRename: (resume) => setRenaming(resume),
      onDelete: (resume) => remove.mutate(resume.id),
      onDuplicate: (resume) => duplicate.mutate(resume.id),
      onToggleFavorite: (resume) =>
        favorite.mutate({ id: resume.id, isFavorite: !resume.isFavorite }),
      onDownload: (resume) => download.mutate(resume.id),
      onReplace: (resume, file) => replace.mutate({ id: resume.id, file }),
      busy: replace.isPending || duplicate.isPending,
    }),
    [preview, remove, duplicate, favorite, download, replace],
  );

  const data = result.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / query.pageSize)) : 1;

  const actions = (
    <>
      <input
        ref={uploadInput}
        type="file"
        accept={ACCEPTED_RESUME_EXTENSIONS}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) upload.mutate(file);
        }}
      />
      <Button disabled={upload.isPending} onClick={() => uploadInput.current?.click()}>
        {upload.isPending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Upload className="size-4" aria-hidden="true" />
        )}
        {upload.isPending ? "Uploading…" : "Upload resume"}
      </Button>
    </>
  );

  return (
    <PageShell title="Resume library" description={DESCRIPTION} actions={actions}>
      <ResumeUpload
        compact
        onFile={(file) => upload.mutate(file)}
        isUploading={upload.isPending || replace.isPending}
        className="mb-6"
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ResumeSearch value={query.search} onChange={setSearch} />
        <div className="flex flex-wrap items-center gap-2">
          <ResumeFilters
            query={query}
            onFileTypeChange={setFileType}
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
          icon={<FileText className="size-5" aria-hidden="true" />}
          title={isFiltered ? "No matching resumes" : "No resumes yet"}
          description={
            isFiltered
              ? "Try a different search term or clear your filters."
              : "Upload a text-based PDF or DOCX to start scoring it against job descriptions."
          }
          {...(isFiltered ? { action: <Button onClick={reset}>Clear filters</Button> } : {})}
        />
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">
            {data.total.toLocaleString()} resume{data.total === 1 ? "" : "s"}
            {result.isFetching ? " · refreshing…" : ""}
          </p>

          {view === "gallery" ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.items.map((resume) => (
                <ResumeCard key={resume.id} resume={resume} handlers={handlers} />
              ))}
            </div>
          ) : (
            <ResumeList resumes={data.items} handlers={handlers} />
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

      <ResumeRenameDialog
        open={renaming !== null}
        initialTitle={renaming?.title ?? ""}
        isPending={rename.isPending}
        onOpenChange={(open) => !open && setRenaming(null)}
        onSubmit={(title) => {
          if (renaming) rename.mutate({ id: renaming.id, title });
          setRenaming(null);
        }}
      />

      <ResumePreview
        open={preview.openId !== null}
        onOpenChange={(open) => !open && preview.close()}
        isPending={preview.result.isPending}
        error={preview.result.isError ? preview.result.error : undefined}
        {...(preview.result.data ? { data: preview.result.data } : {})}
        onRetry={() => preview.result.refetch()}
      />
    </PageShell>
  );
}
