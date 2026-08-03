import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2, Sparkles, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { CardsSkeleton, EmptyState, ErrorState, SuccessState } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useUploadResume } from "@/hooks/use-resumes";
import { runAnalysis } from "@/lib/analyses.functions";
import { formatBytes, errorMessage } from "@/lib/format";
import { createJobDescription } from "@/lib/jobs.functions";
import { jobOptionsQuery, planUsageQuery, resumeOptionsQuery } from "@/lib/queries";
import { jobDescriptionSchema } from "@/lib/schemas";
import { ACCEPTED_RESUME_EXTENSIONS } from "@/lib/services/upload.service";

const TITLE = "New analysis — ResumeRank AI";
const DESCRIPTION = "Score a resume against any job description and get concrete fixes in seconds.";

export const Route = createFileRoute("/_authenticated/analyze")({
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
  component: AnalyzePage,
  pendingComponent: () => (
    <PageShell title="New analysis" description={DESCRIPTION}>
      <CardsSkeleton count={2} />
    </PageShell>
  ),
  errorComponent: ({ error }) => (
    <PageShell title="New analysis" description={DESCRIPTION}>
      <ErrorState error={error} />
    </PageShell>
  ),
});

function AnalyzePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);

  const resumes = useQuery(resumeOptionsQuery);
  const jobs = useQuery(jobOptionsQuery);
  const plan = useQuery(planUsageQuery);

  const [resumeId, setResumeId] = useState("");
  const [jobMode, setJobMode] = useState<"existing" | "new">("new");
  const [jobId, setJobId] = useState("");
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const upload = useUploadResume((resume) => setResumeId(resume.id));

  const analyse = useMutation({
    mutationFn: async () => {
      if (!resumeId) throw new Error("Choose a resume first.");

      let targetJobId = jobId;
      if (jobMode === "new") {
        const parsed = jobDescriptionSchema.safeParse({ title, company, description });
        if (!parsed.success) {
          throw new Error(parsed.error.issues[0]?.message ?? "Check the job description fields.");
        }
        const created = await createJobDescription({ data: parsed.data });
        await queryClient.invalidateQueries({ queryKey: ["job-descriptions"] });
        targetJobId = created.id;
      }

      if (!targetJobId) throw new Error("Choose or paste a job description.");
      return runAnalysis({ data: { resumeId, jobDescriptionId: targetJobId } });
    },
    onSuccess: async (analysis) => {
      setFormError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["analyses"] }),
        queryClient.invalidateQueries({ queryKey: ["plan-usage"] }),
      ]);
      toast.success("Analysis complete", { description: `${analysis.jobTitle} scored ${analysis.atsScore}/100.` });
      navigate({ to: "/analysis/$analysisId", params: { analysisId: analysis.id } });
    },
    onError: (error) => setFormError(errorMessage(error)),
  });

  const quotaReached = plan.data?.limit !== null && (plan.data?.remaining ?? 1) <= 0;
  const busy = analyse.isPending || upload.isPending;

  return (
    <PageShell title="New analysis" description={DESCRIPTION}>
      {plan.isError ? <ErrorState error={plan.error} title="Couldn't load your plan" className="mb-4" /> : null}

      {quotaReached ? (
        <ErrorState
          title="Monthly limit reached"
          error={`You've used all ${plan.data?.limit} free analyses this month. Upgrade to Pro for unlimited analyses.`}
          className="mb-4"
        />
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>1. Choose a resume</CardTitle>
            <CardDescription>PDF or DOCX, text-based (not a scan).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {resumes.isPending ? (
              <CardsSkeleton count={2} />
            ) : resumes.isError ? (
              <ErrorState error={resumes.error} onRetry={() => resumes.refetch()} />
            ) : resumes.data.items.length === 0 ? (
              <EmptyState
                icon={<Upload className="size-5" aria-hidden="true" />}
                title="No resumes yet"
                description="Upload your first resume to get started."
              />
            ) : (
              <div className="space-y-2">
                <Label htmlFor="resume">Saved resumes</Label>
                <Select value={resumeId} onValueChange={setResumeId}>
                  <SelectTrigger id="resume">
                    <SelectValue placeholder="Select a resume" />
                  </SelectTrigger>
                  <SelectContent>
                    {resumes.data.items.map((resume) => (
                      <SelectItem key={resume.id} value={resume.id}>
                        {resume.fileName} · {formatBytes(resume.fileSize)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="rounded-xl border border-dashed border-border p-4">
              <input
                ref={fileInput}
                type="file"
                accept={ACCEPTED_RESUME_EXTENSIONS}
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) upload.mutate(file);
                }}
              />
              <Button
                type="button"
                variant="secondary"
                disabled={upload.isPending}
                onClick={() => fileInput.current?.click()}
              >
                {upload.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="size-4" aria-hidden="true" />
                )}
                {upload.isPending ? "Uploading…" : "Upload a new resume"}
              </Button>
              <p className="mt-2 text-xs text-muted-foreground">
                We extract the text server-side; the file stays private to your account.
              </p>
            </div>

            {upload.isSuccess ? (
              <SuccessState title="Resume ready" description={`${upload.data.fileName} is selected.`} />
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Job description</CardTitle>
            <CardDescription>Paste a new posting or reuse a saved one.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={jobMode === "new" ? "default" : "outline"}
                onClick={() => setJobMode("new")}
              >
                Paste new
              </Button>
              <Button
                type="button"
                size="sm"
                variant={jobMode === "existing" ? "default" : "outline"}
                onClick={() => setJobMode("existing")}
              >
                Use saved
              </Button>
            </div>

            {jobMode === "existing" ? (
              jobs.isPending ? (
                <CardsSkeleton count={2} />
              ) : jobs.isError ? (
                <ErrorState error={jobs.error} onRetry={() => jobs.refetch()} />
              ) : jobs.data.items.length === 0 ? (
                <EmptyState
                  title="No saved job descriptions"
                  description="Paste one now and we'll save it for reuse."
                />
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="job">Saved job descriptions</Label>
                  <Select value={jobId} onValueChange={setJobId}>
                    <SelectTrigger id="job">
                      <SelectValue placeholder="Select a job description" />
                    </SelectTrigger>
                    <SelectContent>
                      {jobs.data.items.map((job) => (
                        <SelectItem key={job.id} value={job.id}>
                          {job.title}
                          {job.company ? ` · ${job.company}` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )
            ) : (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="title">Job title</Label>
                    <Input
                      id="title"
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      placeholder="Senior Frontend Engineer"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="company">Company (optional)</Label>
                    <Input
                      id="company"
                      value={company}
                      onChange={(event) => setCompany(event.target.value)}
                      placeholder="Acme Inc."
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="description">Job description</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    rows={10}
                    placeholder="Paste the full posting here…"
                  />
                  <p className="text-xs text-muted-foreground">
                    {description.trim().length} characters (50 minimum)
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {formError ? <ErrorState error={formError} title="Couldn't run the analysis" className="mt-4" /> : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button size="lg" disabled={busy || quotaReached} onClick={() => analyse.mutate()}>
          {analyse.isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="size-4" aria-hidden="true" />
          )}
          {analyse.isPending ? "Analysing…" : "Run analysis"}
        </Button>
        {plan.data && plan.data.limit !== null ? (
          <p className="text-sm text-muted-foreground">{plan.data.remaining} analyses left this month.</p>
        ) : null}
      </div>
    </PageShell>
  );
}
