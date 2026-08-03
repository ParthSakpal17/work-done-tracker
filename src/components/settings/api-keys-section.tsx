import { Copy, KeyRound, Loader2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState, ErrorState } from "@/components/data-states";
import { SettingsCard } from "@/components/settings/settings-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ApiKeyRecord } from "@/lib/dto";
import { formatDate } from "@/lib/format";
import { createApiKeySchema, type CreateApiKeyInput } from "@/lib/schemas";
import { API_KEY_SCOPES } from "@/lib/settings/catalog";

const EXPIRY_CHOICES = [
  { value: "never", label: "No expiry" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "365", label: "1 year" },
];

export function ApiKeysSection({
  keys,
  issuedToken,
  creating,
  busy,
  onCreate,
  onRevoke,
  onDelete,
}: {
  keys: ApiKeyRecord[];
  issuedToken: string | null;
  creating: boolean;
  busy: boolean;
  onCreate: (input: CreateApiKeyInput) => void;
  onRevoke: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<string[]>(["analyses:read"]);
  const [expiry, setExpiry] = useState("never");
  const [formError, setFormError] = useState<string | null>(null);

  const toggleScope = (value: string, checked: boolean) =>
    setScopes((current) =>
      checked ? [...new Set([...current, value])] : current.filter((scope) => scope !== value),
    );

  const submit = () => {
    const parsed = createApiKeySchema.safeParse({
      name,
      scopes,
      expiresInDays: expiry === "never" ? null : Number(expiry),
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check the key details.");
      return;
    }
    setFormError(null);
    setName("");
    onCreate(parsed.data);
  };

  return (
    <SettingsCard
      id="api-keys"
      title="API keys"
      description="Programmatic access to your resumes, jobs and analyses."
    >
      <div className="space-y-3 rounded-lg border border-border/60 p-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="key-name">Key name</Label>
            <Input
              id="key-name"
              value={name}
              placeholder="CI pipeline"
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="key-expiry">Expires</Label>
            <Select value={expiry} onValueChange={setExpiry}>
              <SelectTrigger id="key-expiry">
                <SelectValue placeholder="Expiry" />
              </SelectTrigger>
              <SelectContent>
                {EXPIRY_CHOICES.map((choice) => (
                  <SelectItem key={choice.value} value={choice.value}>
                    {choice.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Scopes</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {API_KEY_SCOPES.map((scope) => (
              <label key={scope.value} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={scopes.includes(scope.value)}
                  onCheckedChange={(checked) => toggleScope(scope.value, checked === true)}
                  aria-label={scope.label}
                />
                {scope.label}
              </label>
            ))}
          </div>
        </fieldset>

        {formError ? <ErrorState error={formError} title="Couldn't create key" /> : null}

        <Button onClick={submit} disabled={creating}>
          {creating ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <KeyRound className="size-4" aria-hidden="true" />
          )}
          Create API key
        </Button>
      </div>

      {issuedToken ? (
        <div className="space-y-2 rounded-lg border border-primary/40 bg-primary/5 p-3">
          <p className="text-sm font-medium">Copy your key now — it won't be shown again.</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 truncate rounded bg-background px-2 py-1 text-xs">
              {issuedToken}
            </code>
            <Button
              size="icon"
              variant="outline"
              aria-label="Copy API key"
              className="min-h-11 min-w-11"
              onClick={async () => {
                await navigator.clipboard.writeText(issuedToken);
                toast.success("Key copied");
              }}
            >
              <Copy className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}

      {keys.length === 0 ? (
        <EmptyState title="No API keys yet" description="Create a key to use the public API." />
      ) : (
        <ul className="space-y-2">
          {keys.map((key) => (
            <li
              key={key.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 p-3"
            >
              <div className="min-w-0 space-y-1">
                <p className="truncate text-sm font-medium">{key.name}</p>
                <p className="text-xs text-muted-foreground">
                  {key.prefix}… · created {formatDate(key.createdAt)}
                  {key.expiresAt ? ` · expires ${formatDate(key.expiresAt)}` : ""}
                  {key.lastUsedAt ? ` · last used ${formatDate(key.lastUsedAt)}` : " · never used"}
                </p>
                <div className="flex flex-wrap gap-1">
                  {key.scopes.map((scope) => (
                    <Badge key={scope} variant="secondary">
                      {scope}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {key.revokedAt ? (
                  <Badge variant="outline">Revoked</Badge>
                ) : (
                  <Button variant="outline" disabled={busy} onClick={() => onRevoke(key.id)}>
                    Revoke
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Delete key ${key.name}`}
                  className="min-h-11 min-w-11"
                  disabled={busy}
                  onClick={() => onDelete(key.id)}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SettingsCard>
  );
}
