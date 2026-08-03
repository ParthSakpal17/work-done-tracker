import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { renameResumeSchema } from "@/lib/schemas";

/** Rename dialog. Validation mirrors the server schema. */
export function ResumeRenameDialog({
  open,
  initialTitle,
  isPending,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  initialTitle: string;
  isPending?: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (title: string) => void;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTitle(initialTitle);
      setError(null);
    }
  }, [open, initialTitle]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const parsed = renameResumeSchema.shape.title.safeParse(title.trim());
            if (!parsed.success) {
              setError(parsed.error.issues[0]?.message ?? "Enter a valid name.");
              return;
            }
            setError(null);
            onSubmit(parsed.data);
          }}
        >
          <DialogHeader>
            <DialogTitle>Rename resume</DialogTitle>
            <DialogDescription>
              Only the display name changes — the original file stays the same.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-4">
            <Label htmlFor="resume-title">Display name</Label>
            <Input
              id="resume-title"
              value={title}
              autoFocus
              onChange={(event) => setTitle(event.target.value)}
              aria-invalid={error ? true : undefined}
            />
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving…" : "Save name"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
