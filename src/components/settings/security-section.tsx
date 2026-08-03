import { Loader2 } from "lucide-react";
import { useState } from "react";

import { ErrorState } from "@/components/data-states";
import { SettingsCard } from "@/components/settings/settings-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SecurityState } from "@/lib/dto";
import { formatDateTime } from "@/lib/format";
import { changePasswordSchema, type ChangePasswordInput } from "@/lib/schemas";

export function SecuritySection({
  security,
  saving,
  onChangePassword,
}: {
  security: SecurityState;
  saving: boolean;
  onChangePassword: (input: ChangePasswordInput) => void;
}) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const submit = () => {
    const parsed = changePasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check the password fields.");
      return;
    }
    setFormError(null);
    setPassword("");
    setConfirmPassword("");
    onChangePassword(parsed.data);
  };

  return (
    <SettingsCard
      id="security"
      title="Security"
      description="Sign-in methods, password and account activity."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Sign-in methods" value={security.providers.join(", ") || "email"} />
        <Stat label="Active devices" value={String(security.activeSessions)} />
        <Stat label="Active API keys" value={String(security.activeApiKeys)} />
      </div>

      <p className="text-xs text-muted-foreground">
        Last sign-in {security.lastSignInAt ? formatDateTime(security.lastSignInAt) : "unknown"}.
      </p>

      {security.hasPassword ? null : (
        <Badge variant="secondary">
          Set a password to sign in without your identity provider
        </Badge>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm-password">Confirm password</Label>
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
        </div>
      </div>

      {formError ? <ErrorState error={formError} title="Couldn't update password" /> : null}

      <Button onClick={submit} disabled={saving}>
        {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        Update password
      </Button>
    </SettingsCard>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/60 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="truncate text-sm font-medium">{value}</p>
    </div>
  );
}
