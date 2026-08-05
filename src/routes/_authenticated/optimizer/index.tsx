import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FileText, Loader2, Sparkles, Trash2, Wand2 } from "lucide-react";
import { useMemo, useState } from "react";

import { CardsSkeleton, EmptyState, ErrorState, ListSkeleton } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateOptimization, useDeleteOptimization } from "@/hooks/use-optimizer";
import { formatDateTime } from "@/lib/format";
import { jobOptionsQuery, optimizationsQuery, resumeOptionsQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

const TITLE = "AI Resume Optimizer — ResumeRank AI";
const DESCRIPTION =
  "Rewrite, sharpen and keyword-tune any resume with tracked revisions, multiple versions and side-by-side comparison.";

export const Route = createFileRoute("/_authenticated/optimizer/")({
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
  component: OptimizerListPage,
  pendingComponent: () => (
    <PageShell title="Resume optimizer" description={DESCRIPTION}>
      <CardsSkeleton count={2} />
    </PageShell>
  ),
  errorComponent: ({ error }) => (
    <PageShell title="Resume optimizer" description={DESCRIPTION}>
      <ErrorState error={error} />
    </PageShell>
  ),
});

function OptimizerListPage() {
  const navigate = useNavigate();
  const sessions = useQuery(optimizationsQuery);
  const resumes = useQuery(resumeOptionsQuery);
  const jobs = useQuery(jobOptionsQuery);

  const [resumeId, setResumeId] = useState("");
  const [jobId, setJobId] = useState("");
  const [search, setSearch] = useState("");

  const create = useCreateOptimization((detail) => {
    void navigate({ to: "/optimizer/$sessionId", params: { sessionId: detail.session.id } });
  });
  const remove = useDeleteOptimization();

  const resumeItems = resumes.data?.items ?? [];
  const jobItems = jobs.data?.items ?? [];

  const filteredSessions = useMemo(() => {
    const term = search.trim().toLowerCase();
    const items = sessions.data ?? [];
    if (!term) return items;
    return items.filter((session) =>
      `${session.title} ${session.resumeName} ${session.jobTitle}`.toLowerCase().includes(term),
    );
  }, [sessions.data, search]);

  return (
    <PageShell title="Resume optimizer" description={DESCRIPTION}>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Start a new optimization</CardTitle>
            <CardDescription>
              Pick a resume, optionally target a job posting, then run any rewrite action.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {resumes.isPending ? (
              <ListSkeleton rows={2} />
            ) : resumes.isError ? (
              <ErrorState error={resumes.error} onRetry={() => resumes.refetch()} />
            ) : resumeItems.length === 0 ? (
              <EmptyState
                icon={<FileText className="size-5" aria-hidden="true" />}
                title="No resumes yet"
                description="Upload a resume first, then come back to optimise it."
                action={
                  <Button asChild size="sm" variant="secondary">
                    <Link to="/resumes">Go to resumes</Link>
                  </Button>
                }
              />
            ) : (
              <>
                <div className="space-y-2">
                  <Label>Resume</Label>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {resumeItems.map((resume) => (
                      <li key={resume.id}>
                        <button
                          type="button"
                          onClick={() => setResumeId(resume.id)}
                          aria-pressed={resumeId === resume.id}
                          className={cn(
                            "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                            resumeId === resume.id
                              ? "border-primary bg-primary/5"
                              : "border-border hover:bg-accent/40",
                          )}
                        >
                          <FileText className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">{resume.title}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {resume.wordCount} words
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <Label>Target job (optional — unlocks keyword scoring)</Label>
                  {jobs.isError ? (
                    <ErrorState error={jobs.error} onRetry={() => jobs.refetch()} />
                  ) : jobItems.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No saved job descriptions yet. You can still optimise generally.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={jobId === "" ? "default" : "outline"}
                        onClick={() => setJobId("")}
                      >
                        No specific job
                      </Button>
                      {jobItems.map((job) => (
                        <Button
                          key={job.id}
                          type="button"
                          size="sm"
                          variant={jobId === job.id ? "default" : "outline"}
                          onClick={() => setJobId(job.id)}
                        >
                          {job.title}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>

                <Button
                  type="button"
                  disabled={!resumeId || create.isPending}
                  onClick={() => create.mutate({ resumeId, jobDescriptionId: jobId, title: "" })}
                >
                  {create.isPending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="size-4" aria-hidden="true" />
                  )}
                  Open optimizer
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        <div className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold">Your sessions</h2>
              <p className="text-sm text-muted-foreground">
                Every session keeps its full revision history.
              </p>
            </div>
            <div className="w-full max-w-xs space-y-1.5">
              <Label htmlFor="session-search">Search sessions</Label>
              <Input
                id="session-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by resume or role…"
              />
            </div>
          </div>

          {sessions.isPending ? (
            <ListSkeleton rows={3} />
          ) : sessions.isError ? (
            <ErrorState error={sessions.error} onRetry={() => sessions.refetch()} />
          ) : filteredSessions.length === 0 ? (
            <EmptyState
              icon={<Wand2 className="size-5" aria-hidden="true" />}
              title={search ? "No matches" : "No optimizer sessions yet"}
              description={
                search
                  ? "No session matches that search."
                  : "Pick a resume above to start your first optimization."
              }
            />
          ) : (
            <ul className="space-y-2">
              {filteredSessions.map((session) => (
                <li key={session.id}>
                  <Card>
                    <CardContent className="flex flex-wrap items-center gap-3 py-4">
                      <div className="min-w-0 flex-1">
                        <Link
                          to="/optimizer/$sessionId"
                          params={{ sessionId: session.id }}
                          className="block truncate font-display text-sm font-semibold hover:underline"
                        >
                          {session.title || session.resumeName}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">
                          {session.jobTitle || "No target job"} · updated{" "}
                          {formatDateTime(session.updatedAt)}
                        </p>
                      </div>
                      <Badge variant="outline">
                        {session.revisionCount} version{session.revisionCount === 1 ? "" : "s"}
                      </Badge>
                      <Button asChild size="sm" variant="secondary">
                        <Link to="/optimizer/$sessionId" params={{ sessionId: session.id }}>
                          Open
                        </Link>
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Delete ${session.title}`}
                        disabled={remove.isPending}
                        onClick={() => remove.mutate(session.id)}
                      >
                        <Trash2 className="size-4 text-destructive" aria-hidden="true" />
                      </Button>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </PageShell>
  );
}
