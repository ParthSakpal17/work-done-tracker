import {
  Archive,
  ArchiveRestore,
  Copy,
  History,
  MoreVertical,
  Pencil,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { JobRecord } from "@/lib/dto";

export type JobActionHandlers = {
  onView: (job: JobRecord) => void;
  onEdit: (job: JobRecord) => void;
  onDelete: (job: JobRecord) => void;
  onDuplicate: (job: JobRecord) => void;
  onToggleFavorite: (job: JobRecord) => void;
  onToggleArchive: (job: JobRecord) => void;
  onEnrich: (job: JobRecord) => void;
  onHistory: (job: JobRecord) => void;
  busyId?: string | null;
};

/** Action menu for one job. Presentation only — no data access. */
export function JobActions({
  job,
  handlers,
}: {
  job: JobRecord;
  handlers: JobActionHandlers;
}) {
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label={job.isFavorite ? "Remove from favourites" : "Add to favourites"}
        aria-pressed={job.isFavorite}
        onClick={() => handlers.onToggleFavorite(job)}
      >
        <Star
          className={`size-4 ${job.isFavorite ? "fill-warning text-warning" : ""}`}
          aria-hidden="true"
        />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Actions for ${job.title}`}
            disabled={handlers.busyId === job.id}
          >
            <MoreVertical className="size-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem onClick={() => handlers.onEdit(job)}>
            <Pencil className="size-4" aria-hidden="true" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handlers.onEnrich(job)}>
            <Sparkles className="size-4" aria-hidden="true" />
            AI summary & keywords
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handlers.onHistory(job)}>
            <History className="size-4" aria-hidden="true" />
            Version history
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handlers.onDuplicate(job)}>
            <Copy className="size-4" aria-hidden="true" />
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handlers.onToggleArchive(job)}>
            {job.isArchived ? (
              <ArchiveRestore className="size-4" aria-hidden="true" />
            ) : (
              <Archive className="size-4" aria-hidden="true" />
            )}
            {job.isArchived ? "Restore from archive" : "Archive"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => handlers.onDelete(job)}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
