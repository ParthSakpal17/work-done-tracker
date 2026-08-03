import { FileText, Star } from "lucide-react";

import { ResumeActions, type ResumeActionHandlers } from "@/components/resumes/resume-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { ResumeRecord } from "@/lib/dto";
import { formatBytes, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Gallery tile for a single resume. */
export function ResumeCard({
  resume,
  handlers,
  className,
}: {
  resume: ResumeRecord;
  handlers: ResumeActionHandlers;
  className?: string;
}) {
  return (
    <Card className={cn("group flex h-full flex-col", className)}>
      <CardContent className="flex flex-1 flex-col gap-3 py-5">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => handlers.onPreview(resume)}
            className="flex min-w-0 items-start gap-3 text-left"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileText className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-1.5">
                <span className="truncate font-medium text-foreground">{resume.title}</span>
                {resume.isFavorite ? (
                  <Star className="size-3.5 shrink-0 fill-warning text-warning" aria-hidden="true" />
                ) : null}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {resume.fileName}
              </span>
            </span>
          </button>
          <ResumeActions resume={resume} handlers={handlers} />
        </div>

        <dl className="mt-auto grid grid-cols-2 gap-2 text-xs text-muted-foreground">
          <div>
            <dt className="sr-only">Format</dt>
            <dd>
              <Badge variant="outline">{resume.fileType.toUpperCase()}</Badge>
            </dd>
          </div>
          <div className="text-right">
            <dt className="sr-only">Size</dt>
            <dd>{formatBytes(resume.fileSize)}</dd>
          </div>
          <div className="col-span-2 flex items-center justify-between">
            <span>{resume.wordCount.toLocaleString()} words parsed</span>
            <span>{formatDateTime(resume.createdAt)}</span>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
