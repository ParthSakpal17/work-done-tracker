import { Copy, Download, Eye, MoreVertical, Pencil, RefreshCw, Star, Trash2 } from "lucide-react";
import { useRef } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ResumeRecord } from "@/lib/dto";
import { ACCEPTED_RESUME_EXTENSIONS } from "@/lib/services/upload.service";

export type ResumeActionHandlers = {
  onPreview: (resume: ResumeRecord) => void;
  onRename: (resume: ResumeRecord) => void;
  onDelete: (resume: ResumeRecord) => void;
  onDuplicate: (resume: ResumeRecord) => void;
  onToggleFavorite: (resume: ResumeRecord) => void;
  onDownload: (resume: ResumeRecord) => void;
  onReplace: (resume: ResumeRecord, file: File) => void;
  busy?: boolean;
};

/** Action menu for a single resume. Owns no data fetching. */
export function ResumeActions({
  resume,
  handlers,
}: {
  resume: ResumeRecord;
  handlers: ResumeActionHandlers;
}) {
  const replaceInput = useRef<HTMLInputElement>(null);

  return (
    <div className="flex items-center gap-1">
      <input
        ref={replaceInput}
        type="file"
        accept={ACCEPTED_RESUME_EXTENSIONS}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) handlers.onReplace(resume, file);
        }}
      />

      <Button
        variant="ghost"
        size="icon"
        aria-label={resume.isFavorite ? "Remove from favourites" : "Add to favourites"}
        aria-pressed={resume.isFavorite}
        onClick={() => handlers.onToggleFavorite(resume)}
      >
        <Star
          className={`size-4 ${resume.isFavorite ? "fill-warning text-warning" : ""}`}
          aria-hidden="true"
        />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Actions for ${resume.title}`}
            disabled={handlers.busy}
          >
            <MoreVertical className="size-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => handlers.onPreview(resume)}>
            <Eye className="size-4" aria-hidden="true" />
            Preview
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handlers.onRename(resume)}>
            <Pencil className="size-4" aria-hidden="true" />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => replaceInput.current?.click()}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Replace file
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handlers.onDuplicate(resume)}>
            <Copy className="size-4" aria-hidden="true" />
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handlers.onDownload(resume)}>
            <Download className="size-4" aria-hidden="true" />
            Download
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handlers.onDelete(resume)}>
            <Trash2 className="size-4" aria-hidden="true" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
