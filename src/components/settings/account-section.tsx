import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { SettingsCard } from "@/components/settings/settings-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ErrorState } from "@/components/data-states";
import type { ProfileRecord, SecurityState } from "@/lib/dto";
import { errorMessage, formatDate } from "@/lib/format";
import { updateMyProfile } from "@/lib/profile.functions";
import { profileSchema } from "@/lib/schemas";

export function AccountSection({
  profile,
  security,
}: {
  profile: ProfileRecord;
  security: SecurityState;
}) {
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState(profile.fullName);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => setFullName(profile.fullName), [profile.fullName]);

  const save = useMutation({
    mutationFn: async () => {
      const parsed = profileSchema.safeParse({ fullName });
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? "Check your name and try again.");
      }
      return updateMyProfile({ data: parsed.data });
    },
    onSuccess: async () => {
      setFormError(null);
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      await queryClient.invalidateQueries({ queryKey: ["settings"] });
      toast.success("Profile updated");
    },
    onError: (error) => setFormError(errorMessage(error)),
  });

  return (
    <SettingsCard
      id="account"
      title="Account"
      description={`Member since ${formatDate(profile.createdAt)}.`}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="full-name">Full name</Label>
          <Input
            id="full-name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Your name"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" value={security.email} readOnly disabled />
          <p className="text-xs text-muted-foreground">
            {security.emailConfirmed ? "Verified address." : "Awaiting verification."} Email changes
            aren't supported yet.
          </p>
        </div>
      </div>

      {formError ? <ErrorState error={formError} title="Couldn't save" /> : null}

      <Button disabled={save.isPending} onClick={() => save.mutate()}>
        {save.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        Save changes
      </Button>
    </SettingsCard>
  );
}
