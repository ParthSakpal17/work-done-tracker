import { Copy, Download, MoreHorizontal, RefreshCw, Star, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AnalysisRecord } from "@/lib/dto";

export type HistoryRowActions = {
  onToggleFavorite: (record: AnalysisRecord) => void;
  onRerun: (record: AnalysisRecord) => void;
  onDuplicate: (record: AnalysisRecord) => void;
  onDownload: (record: AnalysisRecord) => void;
  onDelete: (record: AnalysisRecord) => void;
  busy: boolean;
};

/** Per-row action set: favourite toggle plus an overflow menu. */
export function HistoryActions({
  record,
  actions,
}: {
  record: AnalysisRecord;
  actions: HistoryRowActions;
}) {
  const canRerun = Boolean(record.resumeId && record.jobDescriptionId);

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label={record.isFavorite ? "Remove from favourites" : "Add to favourites"}
        aria-pressed={record.isFavorite}
        onClick={() => actions.onToggleFavorite(record)}
      >
        <Star
          className={`size-4 ${record.isFavorite ? "fill-warning text-warning" : ""}`}
          aria-hidden="true"
        />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Actions for ${record.jobTitle}`}>
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem
            disabled={!canRerun || actions.busy}
            onSelect={() => actions.onRerun(record)}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Re-run analysis
          </DropdownMenuItem>
          <DropdownMenuItem disabled={actions.busy} onSelect={() => actions.onDuplicate(record)}>
            <Copy className="size-4" aria-hidden="true" />
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem disabled={actions.busy} onSelect={() => actions.onDownload(record)}>
            <Download className="size-4" aria-hidden="true" />
            Download PDF
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            disabled={actions.busy}
            onSelect={() => actions.onDelete(record)}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
