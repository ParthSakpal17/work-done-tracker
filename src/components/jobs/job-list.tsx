import { Archive, Star } from "lucide-react";

import { JobActions, type JobActionHandlers } from "@/components/jobs/job-actions";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { JobRecord } from "@/lib/dto";
import { formatDate } from "@/lib/format";
import { EMPLOYMENT_TYPE_LABELS, formatExperience, formatSalary } from "@/lib/jobs/labels";

export function JobList({
  jobs,
  handlers,
}: {
  jobs: JobRecord[];
  handlers: JobActionHandlers;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Role</TableHead>
            <TableHead className="hidden md:table-cell">Type</TableHead>
            <TableHead className="hidden lg:table-cell">Experience</TableHead>
            <TableHead className="hidden xl:table-cell">Salary</TableHead>
            <TableHead className="hidden sm:table-cell">Updated</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {jobs.map((job) => (
            <TableRow key={job.id}>
              <TableCell>
                <div className="flex items-center gap-2">
                  {job.isFavorite ? (
                    <Star className="size-3.5 fill-warning text-warning" aria-hidden="true" />
                  ) : null}
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => handlers.onView(job)}
                      className="block max-w-[22rem] truncate text-left font-medium text-foreground hover:underline"
                    >
                      {job.title}
                    </button>
                    <p className="truncate text-xs text-muted-foreground">
                      {job.company || "No company"}
                      {job.location ? ` · ${job.location}` : ""}
                    </p>
                  </div>
                  {job.isArchived ? (
                    <Badge variant="outline" className="text-muted-foreground">
                      <Archive className="size-3" aria-hidden="true" />
                      Archived
                    </Badge>
                  ) : null}
                </div>
              </TableCell>
              <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                {EMPLOYMENT_TYPE_LABELS[job.employmentType]}
              </TableCell>
              <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                {formatExperience(job.experienceLevel, job.minExperienceYears) ?? "—"}
              </TableCell>
              <TableCell className="hidden text-sm text-muted-foreground xl:table-cell">
                {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryPeriod) ??
                  "—"}
              </TableCell>
              <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                v{job.version} · {formatDate(job.updatedAt)}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end">
                  <JobActions job={job} handlers={handlers} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
