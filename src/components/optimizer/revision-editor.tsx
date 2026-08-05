import { Copy, Download, Loader2, Save, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import type { RevisionRecord } from "@/lib/dto";
import { revisionActionLabel } from "@/lib/optimizer/actions";

/**
 * The working copy of the current revision: editable, savable as a new tracked
 * version, undoable and exportable.
 */
export function RevisionEditor({
  revision,
  canUndo,
  saving,
  undoing,
  onSave,
  onUndo,
  onExport,
}: {
  revision: RevisionRecord;
  canUndo: boolean;
  saving: boolean;
  undoing: boolean;
  onSave: (content: string) => void;
  onUndo: () => void;
  onExport: () => void;
}) {
  const [content, setContent] = useState(revision.content);

  // Follow the revision the workspace switched to, discarding stale drafts.
  useEffect(() => {
    setContent(revision.content);
  }, [revision.id, revision.content]);

  const dirty = content !== revision.content;

  return (
    <Card>
      <CardHeader className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <CardTitle>Working copy · v{revision.version}</CardTitle>
            <CardDescription>
              {revisionActionLabel(revision.action)}
              {revision.variantLabel ? ` · ${revision.variantLabel}` : ""}
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{revision.metrics.optimizationScore}/100</Badge>
            <Button
              size="sm"
              variant="outline"
              disabled={!canUndo || undoing}
              onClick={onUndo}
            >
              {undoing ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Undo2 className="size-4" aria-hidden="true" />
              )}
              Undo
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void navigator.clipboard
                  .writeText(content)
                  .then(() => toast.success("Copied to clipboard"))
                  .catch(() => toast.error("Couldn't copy"));
              }}
            >
              <Copy className="size-4" aria-hidden="true" />
              Copy
            </Button>
            <Button size="sm" variant="outline" onClick={onExport}>
              <Download className="size-4" aria-hidden="true" />
              Download
            </Button>
            <Button size="sm" disabled={!dirty || saving} onClick={() => onSave(content)}>
              {saving ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="size-4" aria-hidden="true" />
              )}
              Save as new version
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <Textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          rows={26}
          aria-label={`Resume content, version ${revision.version}`}
          className="font-mono text-xs leading-relaxed"
        />
        {dirty ? (
          <p className="text-xs text-muted-foreground">
            Unsaved edits — saving keeps v{revision.version} intact and appends a new version.
          </p>
        ) : null}

        {revision.notes ? (
          <p className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
            {revision.notes}
          </p>
        ) : null}

        {revision.keywordsAdded.length > 0 || revision.weakWordsRemoved.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {revision.keywordsAdded.length > 0 ? (
              <div className="space-y-1.5">
                <p className="text-xs font-medium">Keywords added</p>
                <div className="flex flex-wrap gap-1.5">
                  {revision.keywordsAdded.map((keyword) => (
                    <Badge key={keyword} variant="secondary" className="text-xs font-normal">
                      {keyword}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
            {revision.weakWordsRemoved.length > 0 ? (
              <div className="space-y-1.5">
                <p className="text-xs font-medium">Weak wording removed</p>
                <div className="flex flex-wrap gap-1.5">
                  {revision.weakWordsRemoved.map((phrase) => (
                    <Badge key={phrase} variant="outline" className="text-xs font-normal">
                      {phrase}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
