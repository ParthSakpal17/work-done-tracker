import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BriefcaseBusiness, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState, ErrorState, ListSkeleton } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { JobRecord } from "@/lib/dto";
import { errorMessage, formatDateTime } from "@/lib/format";
import { createJobDescription, deleteJobDescription, updateJobDescription } from "@/lib/jobs.functions";
import { jobsQuery } from "@/lib/queries";
import { jobDescriptionSchema } from "@/lib/schemas";

const TITLE = "Job descriptions — ResumeRank AI";
const DESCRIPTION = "Save postings once and reuse them across resumes.";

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
      <ListSkeleton rows={3} />
    </PageShell>
  ),
  errorComponent: ({ error }) => (
    <PageShell title="Job descriptions" description={DESCRIPTION}>
      <ErrorState error={error} />
    </PageShell>
  ),
});

type Draft = { id: string | null; title: string; company: string; description: string };

const emptyDraft: Draft = { id: null, title: "", company: "", description: "" };

function JobsPage() {
  const queryClient = useQueryClient();
  const jobs = useQuery(jobsQuery);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async (value: Draft) => {
      const parsed = jobDescriptionSchema.safeParse({
        title: value.title,
        company: value.company,
        description: value.description,
      });
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? "Check the fields and try again.");
      }
      if (value.id) {
        return updateJobDescription({ data: { id: value.id, ...parsed.data } });
      }
      return createJobDescription({ data: parsed.data });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["job-descriptions"] });
      setDraft(null);
      setFormError(null);
      toast.success("Job description saved");
    },
    onError: (error) => setFormError(errorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteJobDescription({ data: { id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["job-descriptions"] });
      toast.success("Job description deleted");
    },
    onError: (error) => toast.error("Couldn't delete", { description: errorMessage(error) }),
  });

  const openEdit = (job: JobRecord) =>
    setDraft({ id: job.id, title: job.title, company: job.company, description: job.description });

  return (
    <PageShell
      title="Job descriptions"
      description={DESCRIPTION}
      actions={
        <Button onClick={() => setDraft({ ...emptyDraft })}>
          <Plus className="size-4" aria-hidden="true" />
          Add job description
        </Button>
      }
    >
      {jobs.isPending ? (
        <ListSkeleton rows={3} />
      ) : jobs.isError ? (
        <ErrorState error={jobs.error} onRetry={() => jobs.refetch()} />
      ) : jobs.data.length === 0 ? (
        <EmptyState
          icon={<BriefcaseBusiness className="size-5" aria-hidden="true" />}
          title="No job descriptions saved"
          description="Paste a posting to reuse it across every resume you score."
          action={<Button onClick={() => setDraft({ ...emptyDraft })}>Add your first posting</Button>}
        />
      ) : (
        <div className="space-y-3">
          {jobs.data.map((job) => (
            <Card key={job.id}>
              <CardContent className="flex flex-wrap items-start gap-4 py-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{job.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {job.company ? `${job.company} · ` : ""}
                    {formatDateTime(job.createdAt)}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{job.description}</p>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${job.title}`}
                    onClick={() => openEdit(job)}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${job.title}`}
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(job.id)}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={draft !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDraft(null);
            setFormError(null);
          }
        }}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit job description" : "New job description"}</DialogTitle>
            <DialogDescription>Paste the full posting for the most accurate scoring.</DialogDescription>
          </DialogHeader>

          {draft ? (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="job-title">Job title</Label>
                  <Input
                    id="job-title"
                    value={draft.title}
                    onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="job-company">Company (optional)</Label>
                  <Input
                    id="job-company"
                    value={draft.company}
                    onChange={(event) => setDraft({ ...draft, company: event.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="job-description">Description</Label>
                <Textarea
                  id="job-description"
                  rows={10}
                  value={draft.description}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                />
              </div>
              {formError ? <ErrorState error={formError} title="Couldn't save" /> : null}
            </div>
          ) : null}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button disabled={save.isPending} onClick={() => draft && save.mutate(draft)}>
              {save.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}
