import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
  Upload,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { AnalysisProgress } from "@/components/analysis/analysis-progress";
import { AnalysisReportView } from "@/components/analysis/analysis-report-view";
import { CardsSkeleton, EmptyState, ErrorState } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useRunAnalysis } from "@/hooks/use-analysis";
import { useUploadResume } from "@/hooks/use-resumes";
import { errorMessage, formatBytes } from "@/lib/format";
import { createJobDescription } from "@/lib/jobs.functions";
import { jobOptionsQuery, planUsageQuery, resumeOptionsQuery } from "@/lib/queries";
import { jobDescriptionSchema } from "@/lib/schemas";
import { ACCEPTED_RESUME_EXTENSIONS } from "@/lib/services/upload.service";
import { cn } from "@/lib/utils";

const TITLE = "New analysis — ResumeRank AI";
const DESCRIPTION = "Score a resume against any job description and get concrete fixes in seconds.";

const STEPS = ["Resume", "Job description", "Results"] as const;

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
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);

  const resumes = useQuery(resumeOptionsQuery);
  const jobs = useQuery(jobOptionsQuery);
  const plan = useQuery(planUsageQuery);

  const [step, setStep] = useState(0);
  const [resumeId, setResumeId] = useState("");
  const [resumeSearch, setResumeSearch] = useState("");
  const [jobMode, setJobMode] = useState<"existing" | "new">("existing");
  const [jobId, setJobId] = useState("");
  const [jobSearch, setJobSearch] = useState("");
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const upload = useUploadResume((resume) => setResumeId(resume.id));
  const { run, report, phaseIndex, result, reset } = useRunAnalysis();

  const resumeItems = resumes.data?.items ?? [];
  const jobItems = jobs.data?.items ?? [];

  const filteredResumes = useMemo(() => {
    const term = resumeSearch.trim().toLowerCase();
    if (!term) return resumeItems;
    return resumeItems.filter((resume) =>
      `${resume.title} ${resume.fileName}`.toLowerCase().includes(term),
    );
  }, [resumeItems, resumeSearch]);

  const filteredJobs = useMemo(() => {
    const term = jobSearch.trim().toLowerCase();
    if (!term) return jobItems;
    return jobItems.filter((job) =>
      `${job.title} ${job.company ?? ""}`.toLowerCase().includes(term),
    );
  }, [jobItems, jobSearch]);

  const quotaReached = plan.data?.limit !== null && (plan.data?.remaining ?? 1) <= 0;

  async function startAnalysis() {
    setFormError(null);
    if (!resumeId) {
      setFormError("Choose a resume first.");
      setStep(0);
      return;
    }

    let targetJobId = jobId;
    if (jobMode === "new") {
      const parsed = jobDescriptionSchema.safeParse({ title, company, description });
      if (!parsed.success) {
        setFormError(parsed.error.issues[0]?.message ?? "Check the job description fields.");
        return;
      }
      try {
        const created = await createJobDescription({ data: parsed.data });
        await queryClient.invalidateQueries({ queryKey: ["job-descriptions"] });
        targetJobId = created.id;
        setJobId(created.id);
      } catch (error) {
        setFormError(errorMessage(error));
        return;
      }
    }

    if (!targetJobId) {
      setFormError("Choose or paste a job description.");
      return;
    }

    setStep(2);
    run.mutate({ resumeId, jobDescriptionId: targetJobId });
  }

  function startOver() {
    reset();
    setStep(0);
    setFormError(null);
  }

  return (
    <PageShell title="New analysis" description={DESCRIPTION}>
      <Stepper current={step} />

      {plan.isError ? (
        <ErrorState error={plan.error} title="Couldn't load your plan" className="mb-4" />
      ) : null}

      {quotaReached ? (
        <ErrorState
          title="Monthly limit reached"
          error={`You've used all ${plan.data?.limit} free analyses this month. Upgrade to Pro for unlimited analyses.`}
          className="mb-4"
        />
      ) : null}

      {formError ? <ErrorState error={formError} title="Check this first" className="mb-4" /> : null}

      {step === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Select a resume</CardTitle>
            <CardDescription>PDF or DOCX, text-based (not a scan).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {resumes.isPending ? (
              <CardsSkeleton count={3} />
            ) : resumes.isError ? (
              <ErrorState error={resumes.error} onRetry={() => resumes.refetch()} />
            ) : resumeItems.length === 0 ? (
              <EmptyState
                icon={<Upload className="size-5" aria-hidden="true" />}
                title="No resumes yet"
                description="Upload your first resume to get started."
              />
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="resume-search">Search your resumes</Label>
                  <Input
                    id="resume-search"
                    value={resumeSearch}
                    onChange={(event) => setResumeSearch(event.target.value)}
                    placeholder="Search by name…"
                  />
                </div>

                {filteredResumes.length === 0 ? (
                  <EmptyState
                    title="No matches"
                    description="No resume matches that search."
                  />
                ) : (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {filteredResumes.map((resume) => (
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
                              {resume.fileName} · {formatBytes(resume.fileSize)}
                            </span>
                          </span>
                          {resumeId === resume.id ? (
                            <CheckCircle2 className="ml-auto size-4 shrink-0 text-primary" aria-hidden="true" />
                          ) : null}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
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

            <div className="flex justify-end">
              <Button type="button" disabled={!resumeId} onClick={() => setStep(1)}>
                Continue
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 1 ? (
        <Card>
          <CardHeader>
            <CardTitle>Job description</CardTitle>
            <CardDescription>Reuse a saved posting or paste a new one.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={jobMode === "existing" ? "default" : "outline"}
                onClick={() => setJobMode("existing")}
              >
                Use saved
              </Button>
              <Button
                type="button"
                size="sm"
                variant={jobMode === "new" ? "default" : "outline"}
                onClick={() => setJobMode("new")}
              >
                Paste new
              </Button>
            </div>

            {jobMode === "existing" ? (
              jobs.isPending ? (
                <CardsSkeleton count={3} />
              ) : jobs.isError ? (
                <ErrorState error={jobs.error} onRetry={() => jobs.refetch()} />
              ) : jobItems.length === 0 ? (
                <EmptyState
                  title="No saved job descriptions"
                  description="Paste one now and we'll save it for reuse."
                  action={
                    <Button size="sm" variant="secondary" onClick={() => setJobMode("new")}>
                      Paste a job description
                    </Button>
                  }
                />
              ) : (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="job-search">Search saved postings</Label>
                    <Input
                      id="job-search"
                      value={jobSearch}
                      onChange={(event) => setJobSearch(event.target.value)}
                      placeholder="Search by title or company…"
                    />
                  </div>

                  {filteredJobs.length === 0 ? (
                    <EmptyState title="No matches" description="No posting matches that search." />
                  ) : (
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {filteredJobs.map((job) => (
                        <li key={job.id}>
                          <button
                            type="button"
                            onClick={() => setJobId(job.id)}
                            aria-pressed={jobId === job.id}
                            className={cn(
                              "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                              jobId === job.id
                                ? "border-primary bg-primary/5"
                                : "border-border hover:bg-accent/40",
                            )}
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium">{job.title}</span>
                              <span className="block truncate text-xs text-muted-foreground">
                                {job.company || "No company"}
                              </span>
                            </span>
                            {jobId === job.id ? (
                              <CheckCircle2 className="ml-auto size-4 shrink-0 text-primary" aria-hidden="true" />
                            ) : null}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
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
                    rows={12}
                    placeholder="Paste the full posting here…"
                  />
                  <p className="text-xs text-muted-foreground">
                    We save it so you can reuse it for other resumes.
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-between gap-2">
              <Button type="button" variant="outline" onClick={() => setStep(0)}>
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back
              </Button>
              <Button
                type="button"
                disabled={quotaReached || run.isPending}
                onClick={() => void startAnalysis()}
              >
                {run.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="size-4" aria-hidden="true" />
                )}
                Run analysis
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 2 ? (
        run.isPending ? (
          <Card>
            <CardContent className="py-8">
              <AnalysisProgress phaseIndex={phaseIndex} />
            </CardContent>
          </Card>
        ) : run.isError ? (
          <Card>
            <CardContent className="space-y-4 py-8">
              <ErrorState
                title="The analysis didn't complete"
                error={run.error}
                onRetry={() => void startAnalysis()}
              />
              <Button variant="outline" onClick={startOver}>
                <RotateCcw className="size-4" aria-hidden="true" />
                Start over
              </Button>
            </CardContent>
          </Card>
        ) : result ? (
          <div className="space-y-4">
            <Card>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 py-5">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
                  <div>
                    <p className="font-display text-sm font-semibold">Analysis saved</p>
                    <p className="text-xs text-muted-foreground">
                      {result.resumeName} vs {result.jobTitle}
                    </p>
                  </div>
                  <Badge variant="outline" className="ml-1">
                    {result.atsScore}/100
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={startOver}>
                    <RotateCcw className="size-4" aria-hidden="true" />
                    New analysis
                  </Button>
                  <Button variant="outline" asChild>
                    <Link to="/analysis/$analysisId" params={{ analysisId: result.id }}>
                      Open full report
                    </Link>
                  </Button>
                  <Button onClick={() => report.mutate(result.id)} disabled={report.isPending}>
                    {report.isPending ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Download className="size-4" aria-hidden="true" />
                    )}
                    {report.isPending ? "Preparing…" : "Download PDF"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <AnalysisReportView analysis={result} />
          </div>
        ) : (
          <Card>
            <CardContent className="py-8">
              <CardsSkeleton count={3} />
            </CardContent>
          </Card>
        )
      ) : null}
    </PageShell>
  );
}

function Stepper({ current }: { current: number }) {
  return (
    <ol className="mb-4 flex flex-wrap items-center gap-2">
      {STEPS.map((label, index) => (
        <li key={label} className="flex items-center gap-2">
          <span
            className={cn(
              "flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold",
              index === current
                ? "border-primary bg-primary/10 text-primary"
                : index < current
                  ? "border-success/30 bg-success/10 text-success"
                  : "border-border text-muted-foreground",
            )}
          >
            <span className="tabular-nums">{index + 1}</span>
            {label}
          </span>
          {index < STEPS.length - 1 ? (
            <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
          ) : null}
        </li>
      ))}
    </ol>
  );
}
