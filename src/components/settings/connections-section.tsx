import { SettingsCard } from "@/components/settings/settings-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ConnectedAccountRecord } from "@/lib/dto";
import { formatDate } from "@/lib/format";
import { CONNECTABLE_PROVIDERS } from "@/lib/settings/catalog";

export function ConnectionsSection({
  accounts,
  email,
  busy,
  onConnect,
  onDisconnect,
}: {
  accounts: ConnectedAccountRecord[];
  email: string;
  busy: boolean;
  onConnect: (provider: string) => void;
  onDisconnect: (provider: string) => void;
}) {
  const byProvider = new Map(accounts.map((account) => [account.provider, account]));

  return (
    <SettingsCard
      id="connections"
      title="Connected accounts"
      description="Link services to sign in faster and import job postings."
    >
      <ul className="space-y-2">
        {CONNECTABLE_PROVIDERS.map((provider) => {
          const account = byProvider.get(provider.value);
          return (
            <li
              key={provider.value}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 p-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {provider.label}
                  {account ? (
                    <Badge className="ml-2" variant="secondary">
                      Connected
                    </Badge>
                  ) : null}
                </p>
                <p className="text-xs text-muted-foreground">
                  {account
                    ? `${account.accountEmail || email} · since ${formatDate(account.connectedAt)}`
                    : provider.description}
                </p>
              </div>
              {account ? (
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => onDisconnect(provider.value)}
                >
                  Disconnect
                </Button>
              ) : (
                <Button variant="outline" disabled={busy} onClick={() => onConnect(provider.value)}>
                  Connect
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </SettingsCard>
  );
}
