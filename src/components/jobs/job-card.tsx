import { Archive, Briefcase, MapPin, Sparkles } from "lucide-react";

import { JobActions, type JobActionHandlers } from "@/components/jobs/job-actions";
import { TagChips } from "@/components/jobs/tag-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import type { JobRecord } from "@/lib/dto";
import { formatDate } from "@/lib/format";
import { EMPLOYMENT_TYPE_LABELS, formatExperience, formatSalary } from "@/lib/jobs/labels";
import { htmlToPlainText } from "@/lib/jobs/rich-text";

export function JobCard({
  job,
  handlers,
}: {
  job: JobRecord;
  handlers: JobActionHandlers;
}) {
  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryPeriod);
  const experience = formatExperience(job.experienceLevel, job.minExperienceYears);
  const excerpt = job.aiSummary || htmlToPlainText(job.description).slice(0, 220);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
        <div className="min-w-0 space-y-1">
          <button
            type="button"
            onClick={() => handlers.onView(job)}
            className="block truncate text-left font-display text-base font-semibold text-foreground hover:underline"
          >
            {job.title}
          </button>
          <p className="truncate text-sm text-muted-foreground">
            {job.company || "No company"}
            {job.location ? ` · ${job.location}` : ""}
          </p>
        </div>
        <JobActions job={job} handlers={handlers} />
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {job.employmentType !== "unspecified" ? (
            <Badge variant="secondary">
              <Briefcase className="size-3" aria-hidden="true" />
              {EMPLOYMENT_TYPE_LABELS[job.employmentType]}
            </Badge>
          ) : null}
          {experience ? <Badge variant="secondary">{experience}</Badge> : null}
          {job.location ? (
            <Badge variant="outline">
              <MapPin className="size-3" aria-hidden="true" />
              {job.location}
            </Badge>
          ) : null}
          {job.isArchived ? (
            <Badge variant="outline" className="text-muted-foreground">
              <Archive className="size-3" aria-hidden="true" />
              Archived
            </Badge>
          ) : null}
        </div>

        <p className="line-clamp-3 text-sm text-muted-foreground">
          {excerpt || "No description text yet."}
        </p>

        {job.keywords.length > 0 ? (
          <TagChips values={job.keywords} limit={6} variant="outline" />
        ) : (
          <Button variant="ghost" size="sm" onClick={() => handlers.onEnrich(job)}>
            <Sparkles className="size-4" aria-hidden="true" />
            Extract keywords with AI
          </Button>
        )}
      </CardContent>

      <CardFooter className="justify-between text-xs text-muted-foreground">
        <span>{salary ?? "Salary not set"}</span>
        <span>
          v{job.version} · {formatDate(job.updatedAt)}
        </span>
      </CardFooter>
    </Card>
  );
}
