import { Download, FileJson, GitCompare, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/** Bulk action bar shown while rows are selected. */
export function HistoryToolbar({
  count,
  canCompare,
  busy,
  onCompare,
  onExport,
  onDownload,
  onDelete,
  onSelectAll,
  onClear,
}: {
  count: number;
  canCompare: boolean;
  busy: boolean;
  onCompare: () => void;
  onExport: () => void;
  onDownload: () => void;
  onDelete: () => void;
  onSelectAll: () => void;
  onClear: () => void;
}) {
  if (count === 0) return null;

  return (
    <Card className="border-primary/40 bg-primary/[0.04]">
      <CardContent className="flex flex-wrap items-center gap-2 py-3">
        <p className="mr-1 text-sm font-medium text-foreground">
          {count} selected
        </p>
        <Button variant="ghost" size="sm" onClick={onSelectAll}>
          Select all on page
        </Button>
        <div className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden="true" />
        <Button variant="outline" size="sm" disabled={!canCompare} onClick={onCompare}>
          <GitCompare className="size-4" aria-hidden="true" />
          Compare
        </Button>
        <Button variant="outline" size="sm" disabled={busy} onClick={onExport}>
          <FileJson className="size-4" aria-hidden="true" />
          Export JSON
        </Button>
        <Button variant="outline" size="sm" disabled={busy} onClick={onDownload}>
          <Download className="size-4" aria-hidden="true" />
          Download PDFs
        </Button>
        <Button variant="destructive" size="sm" disabled={busy} onClick={onDelete}>
          <Trash2 className="size-4" aria-hidden="true" />
          Delete
        </Button>
        <Button variant="ghost" size="sm" className="ml-auto" onClick={onClear}>
          <X className="size-4" aria-hidden="true" />
          Clear
        </Button>
      </CardContent>
    </Card>
  );
}
