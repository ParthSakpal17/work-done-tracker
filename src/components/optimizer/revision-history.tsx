import { Download, RotateCcw, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { RevisionRecord } from "@/lib/dto";
import { formatDateTime } from "@/lib/format";
import { revisionActionLabel } from "@/lib/optimizer/actions";
import { cn } from "@/lib/utils";

/**
 * Full append-only revision history. Every version stays selectable, so the
 * user can compare, restore or export any point in time.
 */
export function RevisionHistory({
  revisions,
  currentId,
  compareIds,
  busy,
  onSelect,
  onCompare,
  onRestore,
  onExport,
  onDelete,
}: {
  revisions: RevisionRecord[];
  currentId: string | null;
  compareIds: { left: string; right: string };
  busy: boolean;
  onSelect: (revisionId: string) => void;
  onCompare: (side: "left" | "right", revisionId: string) => void;
  onRestore: (revisionId: string) => void;
  onExport: (revisionId: string) => void;
  onDelete: (revisionId: string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Revision history</CardTitle>
        <CardDescription>
          {revisions.length} version{revisions.length === 1 ? "" : "s"} tracked. Nothing is ever
          overwritten.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="space-y-2">
          {[...revisions].reverse().map((revision) => {
            const isCurrent = revision.id === currentId;
            const side =
              compareIds.left === revision.id
                ? "left"
                : compareIds.right === revision.id
                  ? "right"
                  : null;

            return (
              <li
                key={revision.id}
                className={cn(
                  "rounded-xl border p-3 transition-colors",
                  isCurrent ? "border-primary bg-primary/5" : "border-border",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelect(revision.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-semibold">v{revision.version}</span>
                      <span className="truncate text-sm">{revisionActionLabel(revision.action)}</span>
                      {revision.variantLabel ? (
                        <Badge variant="secondary" className="text-xs font-normal">
                          {revision.variantLabel}
                        </Badge>
                      ) : null}
                      {isCurrent ? <Badge className="text-xs">Current</Badge> : null}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {formatDateTime(revision.createdAt)} · score{" "}
                      {revision.metrics.optimizationScore}/100
                      {revision.model ? ` · ${revision.model}` : ""}
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      size="sm"
                      variant={side === "left" ? "default" : "outline"}
                      onClick={() => onCompare("left", revision.id)}
                    >
                      A
                    </Button>
                    <Button
                      size="sm"
                      variant={side === "right" ? "default" : "outline"}
                      onClick={() => onCompare("right", revision.id)}
                    >
                      B
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Download v${revision.version}`}
                      onClick={() => onExport(revision.id)}
                    >
                      <Download className="size-4" aria-hidden="true" />
                    </Button>
                    {!isCurrent ? (
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={busy}
                        aria-label={`Restore v${revision.version}`}
                        onClick={() => onRestore(revision.id)}
                      >
                        <RotateCcw className="size-4" aria-hidden="true" />
                      </Button>
                    ) : null}
                    {!isCurrent && revision.action !== "base" ? (
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={busy}
                        aria-label={`Delete v${revision.version}`}
                        onClick={() => onDelete(revision.id)}
                      >
                        <Trash2 className="size-4 text-destructive" aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                </div>

                {revision.changes.length > 0 ? (
                  <ul className="mt-2 space-y-1 border-t border-border/60 pt-2">
                    {revision.changes.slice(0, 4).map((change, index) => (
                      <li key={index} className="text-xs text-muted-foreground">
                        · {change}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
