import { ExternalLink, Loader2, Pencil, Sparkles } from "lucide-react";

import { TagChips } from "@/components/jobs/tag-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { JobRecord } from "@/lib/dto";
import { formatDateTime } from "@/lib/format";
import {
  EMPLOYMENT_TYPE_LABELS,
  JOB_SOURCE_LABELS,
  formatExperience,
  formatSalary,
} from "@/lib/jobs/labels";
import { htmlToPlainText } from "@/lib/jobs/rich-text";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm text-foreground">{value}</p>
    </div>
  );
}

export function JobDetail({
  job,
  isEnriching,
  onOpenChange,
  onEdit,
  onEnrich,
}: {
  job: JobRecord | null;
  isEnriching: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (job: JobRecord) => void;
  onEnrich: (job: JobRecord) => void;
}) {
  return (
    <Sheet open={job !== null} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        {job ? (
          <>
            <SheetHeader>
              <SheetTitle className="font-display">{job.title}</SheetTitle>
              <SheetDescription>
                {job.company || "No company"}
                {job.location ? ` · ${job.location}` : ""} · v{job.version} · updated{" "}
                {formatDateTime(job.updatedAt)}
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-6 px-4 pb-8">
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => onEdit(job)}>
                  <Pencil className="size-4" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isEnriching}
                  onClick={() => onEnrich(job)}
                >
                  {isEnriching ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="size-4" aria-hidden="true" />
                  )}
                  Refresh AI summary
                </Button>
                {job.sourceUrl ? (
                  <Button size="sm" variant="ghost" asChild>
                    <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="size-4" aria-hidden="true" />
                      Original posting
                    </a>
                  </Button>
                ) : null}
              </div>

              {job.aiSummary ? (
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">
                    AI summary
                  </p>
                  <p className="text-sm text-foreground">{job.aiSummary}</p>
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-4">
                <Field label="Employment type" value={EMPLOYMENT_TYPE_LABELS[job.employmentType]} />
                <Field
                  label="Experience"
                  value={formatExperience(job.experienceLevel, job.minExperienceYears) ?? "—"}
                />
                <Field
                  label="Salary"
                  value={
                    formatSalary(
                      job.salaryMin,
                      job.salaryMax,
                      job.salaryCurrency,
                      job.salaryPeriod,
                    ) ?? "—"
                  }
                />
                <Field label="Source" value={JOB_SOURCE_LABELS[job.source]} />
                <Field label="Education" value={job.education || "—"} />
                <Field label="Status" value={job.isArchived ? "Archived" : "Active"} />
              </div>

              <Separator />

              <section className="space-y-2">
                <h3 className="font-display text-sm font-semibold">Keywords</h3>
                <TagChips values={job.keywords} variant="outline" emptyLabel="No keywords yet" />
              </section>

              <section className="space-y-2">
                <h3 className="font-display text-sm font-semibold">Required skills</h3>
                <TagChips values={job.requiredSkills} emptyLabel="None listed" />
              </section>

              <section className="space-y-2">
                <h3 className="font-display text-sm font-semibold">Preferred skills</h3>
                <TagChips values={job.preferredSkills} variant="outline" emptyLabel="None listed" />
              </section>

              {job.responsibilities.length > 0 ? (
                <section className="space-y-2">
                  <h3 className="font-display text-sm font-semibold">Responsibilities</h3>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {job.responsibilities.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              ) : null}

              <Separator />

              <section className="space-y-2">
                <h3 className="font-display text-sm font-semibold">Full description</h3>
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {htmlToPlainText(job.description)}
                </p>
              </section>

              {job.externalId ? (
                <Badge variant="outline">External ID: {job.externalId}</Badge>
              ) : null}
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
