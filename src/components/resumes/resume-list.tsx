import { FileText, Star } from "lucide-react";

import { ResumeActions, type ResumeActionHandlers } from "@/components/resumes/resume-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { ResumeRecord } from "@/lib/dto";
import { formatBytes, formatDateTime } from "@/lib/format";

/** Dense list view of resumes. */
export function ResumeList({
  resumes,
  handlers,
}: {
  resumes: ResumeRecord[];
  handlers: ResumeActionHandlers;
}) {
  return (
    <ul className="space-y-3">
      {resumes.map((resume) => (
        <li key={resume.id}>
          <Card>
            <CardContent className="flex flex-wrap items-center gap-4 py-4">
              <button
                type="button"
                onClick={() => handlers.onPreview(resume)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FileText className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate font-medium text-foreground">{resume.title}</span>
                    {resume.isFavorite ? (
                      <Star
                        className="size-3.5 shrink-0 fill-warning text-warning"
                        aria-hidden="true"
                      />
                    ) : null}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {resume.fileName} · {formatBytes(resume.fileSize)} ·{" "}
                    {formatDateTime(resume.createdAt)}
                  </span>
                </span>
              </button>

              <Badge variant="outline">{resume.fileType.toUpperCase()}</Badge>
              <span className="hidden text-xs text-muted-foreground sm:inline">
                {resume.wordCount.toLocaleString()} words
              </span>
              <ResumeActions resume={resume} handlers={handlers} />
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
