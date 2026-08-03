import { Download, Loader2, LogOut, Trash2 } from "lucide-react";
import { useState } from "react";

import { ErrorState } from "@/components/data-states";
import { SettingsCard } from "@/components/settings/settings-primitives";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { deleteAccountSchema, type DeleteAccountInput } from "@/lib/schemas";

export function DangerSection({
  exporting,
  deleting,
  onExport,
  onSignOut,
  onDelete,
}: {
  exporting: boolean;
  deleting: boolean;
  onExport: () => void;
  onSignOut: () => void;
  onDelete: (input: DeleteAccountInput) => void;
}) {
  const [confirmation, setConfirmation] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const submit = () => {
    const parsed = deleteAccountSchema.safeParse({ confirmation, reason });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Type DELETE to confirm.");
      return;
    }
    setFormError(null);
    onDelete(parsed.data);
  };

  return (
    <>
      <SettingsCard
        id="data"
        title="Your data"
        description="Download a portable copy of everything in your account."
      >
        <Button variant="outline" disabled={exporting} onClick={onExport}>
          {exporting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="size-4" aria-hidden="true" />
          )}
          Export my data (JSON)
        </Button>
      </SettingsCard>

      <SettingsCard
        id="danger"
        title="Account"
        description="Sign out of this device, or permanently delete your account."
      >
        <Button variant="outline" onClick={onSignOut}>
          <LogOut className="size-4" aria-hidden="true" />
          Sign out
        </Button>

        <div className="space-y-3 rounded-lg border border-destructive/40 p-3">
          <div className="space-y-1">
            <p className="text-sm font-medium text-destructive">Delete account</p>
            <p className="text-xs text-muted-foreground">
              This removes your resumes, job descriptions, analyses and billing history. It cannot
              be undone.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="delete-reason">Reason (optional)</Label>
            <Textarea
              id="delete-reason"
              value={reason}
              rows={2}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Help us understand why you're leaving"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="delete-confirm">Type DELETE to confirm</Label>
            <Input
              id="delete-confirm"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value.toUpperCase())}
              placeholder="DELETE"
            />
          </div>

          {formError ? <ErrorState error={formError} title="Couldn't delete account" /> : null}

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" disabled={deleting}>
                {deleting ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="size-4" aria-hidden="true" />
                )}
                Delete my account
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  Every resume, analysis and invoice tied to this account will be erased
                  permanently.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep my account</AlertDialogCancel>
                <AlertDialogAction onClick={submit}>Delete permanently</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </SettingsCard>
    </>
  );
}
