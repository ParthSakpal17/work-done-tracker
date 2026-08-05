import { useMemo } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { RevisionRecord } from "@/lib/dto";
import { diffLines, summarizeDiff } from "@/lib/optimizer/diff";
import { revisionActionLabel } from "@/lib/optimizer/actions";
import { cn } from "@/lib/utils";

const ROW_STYLES: Record<string, { left: string; right: string }> = {
  equal: { left: "", right: "" },
  removed: { left: "bg-destructive/10 text-foreground", right: "" },
  added: { left: "", right: "bg-success/10 text-foreground" },
  changed: { left: "bg-warning/10 text-foreground", right: "bg-success/10 text-foreground" },
};

/** Side-by-side line diff between any two tracked revisions. */
export function RevisionCompare({
  left,
  right,
}: {
  left: RevisionRecord | null;
  right: RevisionRecord | null;
}) {
  const rows = useMemo(
    () => (left && right ? diffLines(left.content, right.content) : []),
    [left, right],
  );
  const summary = useMemo(() => summarizeDiff(rows), [rows]);

  if (!left || !right) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Compare versions</CardTitle>
          <CardDescription>Pick an A and a B version in the history list.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-2">
        <CardTitle>Compare versions</CardTitle>
        <CardDescription>
          A: v{left.version} {revisionActionLabel(left.action)} · B: v{right.version}{" "}
          {revisionActionLabel(right.action)}
        </CardDescription>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline">{summary.added} added</Badge>
          <Badge variant="outline">{summary.removed} removed</Badge>
          <Badge variant="outline">{summary.changed} rewritten</Badge>
          <Badge variant="outline">
            score {left.metrics.optimizationScore} → {right.metrics.optimizationScore}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border text-xs">
          <div className="bg-muted/60 px-3 py-2 font-medium">A · v{left.version}</div>
          <div className="bg-muted/60 px-3 py-2 font-medium">B · v{right.version}</div>

          {rows.map((row, index) => {
            const style = ROW_STYLES[row.kind] ?? ROW_STYLES["equal"]!;
            return (
              <div key={index} className="contents">
                <pre
                  className={cn(
                    "whitespace-pre-wrap break-words bg-card px-3 py-1 font-mono text-xs leading-relaxed",
                    style.left,
                  )}
                >
                  {row.left ?? ""}
                </pre>
                <pre
                  className={cn(
                    "whitespace-pre-wrap break-words bg-card px-3 py-1 font-mono text-xs leading-relaxed",
                    style.right,
                  )}
                >
                  {row.right ?? ""}
                </pre>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
