import { History, Loader2, RotateCcw } from "lucide-react";

import { EmptyState, ErrorState, ListSkeleton } from "@/components/data-states";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { JobVersionRecord } from "@/lib/dto";
import { formatDateTime } from "@/lib/format";
import { htmlToPlainText } from "@/lib/jobs/rich-text";

export function JobVersionHistory({
  open,
  jobTitle,
  versions,
  isPending,
  isError,
  error,
  restoringId,
  onOpenChange,
  onRestore,
  onRetry,
}: {
  open: boolean;
  jobTitle: string;
  versions: JobVersionRecord[];
  isPending: boolean;
  isError: boolean;
  error?: unknown;
  restoringId?: string | null;
  onOpenChange: (open: boolean) => void;
  onRestore: (version: JobVersionRecord) => void;
  onRetry: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Version history</DialogTitle>
          <DialogDescription>
            Every save creates a snapshot of {jobTitle || "this job"}. Restore one to roll back.
          </DialogDescription>
        </DialogHeader>

        {isPending ? (
          <ListSkeleton rows={3} />
        ) : isError ? (
          <ErrorState error={error} onRetry={onRetry} />
        ) : versions.length === 0 ? (
          <EmptyState
            icon={<History className="size-5" aria-hidden="true" />}
            title="No earlier versions"
            description="Snapshots appear here after you edit and save this job."
          />
        ) : (
          <ScrollArea className="max-h-[55vh] pr-3">
            <ol className="space-y-3">
              {versions.map((version) => (
                <li
                  key={version.id}
                  className="rounded-lg border border-border p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-foreground">
                        Version {version.version} · {version.snapshot.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(version.createdAt)}
                        {version.changeNote ? ` · ${version.changeNote}` : ""}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={restoringId === version.id}
                      onClick={() => onRestore(version)}
                    >
                      {restoringId === version.id ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <RotateCcw className="size-4" aria-hidden="true" />
                      )}
                      Restore
                    </Button>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                    {htmlToPlainText(version.snapshot.description).slice(0, 200)}
                  </p>
                </li>
              ))}
            </ol>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}
