import { FileText, Briefcase, ExternalLink } from "lucide-react";

import { ReportSection } from "@/components/analysis/report/report-section";
import { TERM_TONE, TermList } from "@/components/analysis/term-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { JobRecord, ResumePreview } from "@/lib/dto";
import { formatBytes, formatDate } from "@/lib/format";
import { htmlToPlainText } from "@/lib/jobs/rich-text";
import { EMPLOYMENT_TYPE_LABELS, EXPERIENCE_LEVEL_LABELS } from "@/lib/jobs/labels";

function DocumentBody({ text, emptyLabel }: { text: string; emptyLabel: string }) {
  if (!text.trim()) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{emptyLabel}</p>;
  }
  return (
    <ScrollArea className="h-72 rounded-xl border border-border bg-muted/30 print:h-auto">
      <pre className="whitespace-pre-wrap p-4 font-sans text-sm leading-relaxed text-foreground/90">
        {text}
      </pre>
    </ScrollArea>
  );
}

/** Resume preview: parsed text plus a link to the original file. */
export function ResumePreviewSection({
  preview,
  resumeName,
}: {
  preview: ResumePreview | null;
  resumeName: string;
}) {
  return (
    <ReportSection
      id="resume-preview"
      title="Resume preview"
      description={
        preview
          ? `${preview.resume.fileName} · ${formatBytes(preview.resume.fileSize)} · uploaded ${formatDate(preview.resume.createdAt)}`
          : `${resumeName || "This resume"} is no longer available in your library.`
      }
      icon={<FileText className="size-4 text-primary" aria-hidden="true" />}
      actions={
        preview?.fileUrl ? (
          <Button variant="outline" size="sm" asChild>
            <a href={preview.fileUrl} target="_blank" rel="noreferrer">
              <ExternalLink className="size-4" aria-hidden="true" />
              Open original
            </a>
          </Button>
        ) : null
      }
      contentClassName="space-y-3"
    >
      {preview ? (
        <>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="font-normal">
              {preview.parsed?.wordCount ?? 0} words
            </Badge>
            <Badge variant="outline" className="font-normal">
              {preview.parsed?.charCount ?? 0} characters
            </Badge>
            {preview.parsed?.parser ? (
              <Badge variant="outline" className="font-normal">
                {preview.parsed.parser}
              </Badge>
            ) : null}
          </div>
          <DocumentBody
            text={preview.parsed?.content ?? ""}
            emptyLabel="No parsed text is stored for this resume."
          />
        </>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">
          The resume used for this analysis has been deleted, so its preview is unavailable.
        </p>
      )}
    </ReportSection>
  );
}

/** Job description preview with the structured requirements it was scored on. */
export function JobPreviewSection({ job, jobTitle }: { job: JobRecord | null; jobTitle: string }) {
  return (
    <ReportSection
      id="job-preview"
      title="Job description preview"
      description={
        job
          ? [job.company, job.location, EMPLOYMENT_TYPE_LABELS[job.employmentType], EXPERIENCE_LEVEL_LABELS[job.experienceLevel]]
              .filter(Boolean)
              .join(" · ") || "The posting scored in this analysis."
          : `${jobTitle || "This posting"} is no longer in your library.`
      }
      icon={<Briefcase className="size-4 text-primary" aria-hidden="true" />}
      contentClassName="space-y-4"
    >
      {job ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-semibold text-foreground">Required skills</p>
              <TermList
                terms={job.requiredSkills}
                tone={TERM_TONE.neutral}
                emptyLabel="No required skills were captured."
              />
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-foreground">Preferred skills</p>
              <TermList
                terms={job.preferredSkills}
                tone={TERM_TONE.neutral}
                emptyLabel="No preferred skills were captured."
              />
            </div>
          </div>
          <DocumentBody
            text={htmlToPlainText(job.description)}
            emptyLabel="This posting has no description text."
          />
        </>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">
          The job description used for this analysis has been deleted.
        </p>
      )}
    </ReportSection>
  );
}
