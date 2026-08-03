import { Monitor } from "lucide-react";

import { EmptyState } from "@/components/data-states";
import { SettingsCard } from "@/components/settings/settings-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SessionRecord } from "@/lib/dto";
import { formatDateTime } from "@/lib/format";

export function SessionsSection({
  sessions,
  busy,
  onRevoke,
  onRevokeOthers,
}: {
  sessions: SessionRecord[];
  busy: boolean;
  onRevoke: (id: string) => void;
  onRevokeOthers: () => void;
}) {
  return (
    <SettingsCard
      id="sessions"
      title="Sessions"
      description="Devices that have signed in to your account."
    >
      {sessions.length === 0 ? (
        <EmptyState
          title="No tracked devices"
          description="This device will appear here after your next sign-in."
        />
      ) : (
        <>
          <ul className="space-y-2">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Monitor className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {session.browser || "Unknown browser"} · {session.platform || "Unknown OS"}
                      {session.isCurrent ? (
                        <Badge className="ml-2" variant="secondary">
                          This device
                        </Badge>
                      ) : null}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {session.ipAddress || "IP hidden"} · last active{" "}
                      {formatDateTime(session.lastSeenAt)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  disabled={busy || session.isCurrent}
                  onClick={() => onRevoke(session.id)}
                >
                  Sign out
                </Button>
              </li>
            ))}
          </ul>

          <Button variant="outline" disabled={busy} onClick={onRevokeOthers}>
            Sign out all other devices
          </Button>
        </>
      )}
    </SettingsCard>
  );
}
