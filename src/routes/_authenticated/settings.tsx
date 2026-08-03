import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { CardsSkeleton, ErrorState } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import { AccountSection } from "@/components/settings/account-section";
import { ApiKeysSection } from "@/components/settings/api-keys-section";
import { AppearanceSection } from "@/components/settings/appearance-section";
import { AuditSection } from "@/components/settings/audit-section";
import { ConnectionsSection } from "@/components/settings/connections-section";
import { DangerSection } from "@/components/settings/danger-section";
import { NotificationsSection } from "@/components/settings/notifications-section";
import { PrivacySection } from "@/components/settings/privacy-section";
import { SecuritySection } from "@/components/settings/security-section";
import { SessionsSection } from "@/components/settings/sessions-section";
import { SettingsNav } from "@/components/settings/settings-nav";
import { useSettings } from "@/hooks/use-settings";
import { registerSession } from "@/lib/settings.functions";
import { signOutCleanly } from "@/lib/sign-out";

const TITLE = "Settings — ResumeRank AI";
const DESCRIPTION =
  "Manage your account, appearance, notifications, security, privacy, API keys and data.";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
  pendingComponent: () => (
    <PageShell title="Settings" description={DESCRIPTION}>
      <CardsSkeleton count={3} />
    </PageShell>
  ),
  errorComponent: ({ error }) => (
    <PageShell title="Settings" description={DESCRIPTION}>
      <ErrorState error={error} />
    </PageShell>
  ),
});

function SettingsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const settings = useSettings();
  const [issuedToken, setIssuedToken] = useState<string | null>(null);

  const overview = settings.overview;

  // Record this browser as a device once the settings page is open.
  useEffect(() => {
    if (!overview.data) return;
    const { userAgent, platform } = window.navigator;
    registerSession({
      data: {
        sessionToken: `${platform}-${userAgent}`.slice(0, 180),
        device: /Mobi|Android/i.test(userAgent) ? "Mobile" : "Desktop",
        browser: browserName(userAgent),
        platform,
      },
    }).catch(() => undefined);
  }, [overview.data]);

  const handleSignOut = async () => {
    await signOutCleanly(queryClient);
    navigate({ to: "/auth", replace: true });
  };

  const handleDelete = (input: Parameters<typeof settings.deleteAccount.mutate>[0]) => {
    settings.deleteAccount.mutate(input, {
      onSuccess: async () => {
        await signOutCleanly(queryClient);
        navigate({ to: "/", replace: true });
      },
    });
  };

  if (overview.isPending) {
    return (
      <PageShell title="Settings" description={DESCRIPTION}>
        <CardsSkeleton count={3} />
      </PageShell>
    );
  }

  if (overview.isError) {
    return (
      <PageShell title="Settings" description={DESCRIPTION}>
        <ErrorState error={overview.error} onRetry={() => overview.refetch()} />
      </PageShell>
    );
  }

  const data = overview.data;
  const savingPreferences = settings.preferences.isPending;

  return (
    <PageShell title="Settings" description={DESCRIPTION}>
      <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
        <SettingsNav className="lg:sticky lg:top-24 lg:self-start" />

        <div className="space-y-4">
          <AccountSection profile={data.profile} security={data.security} />

          <AppearanceSection
            preferences={data.preferences}
            saving={savingPreferences}
            onSave={(patch) => settings.preferences.mutate(patch)}
          />

          <NotificationsSection
            preferences={data.preferences}
            saving={savingPreferences}
            onSave={(patch) => settings.preferences.mutate(patch)}
          />

          <SecuritySection
            security={data.security}
            saving={settings.password.isPending}
            onChangePassword={(input) => settings.password.mutate(input)}
          />

          <PrivacySection
            preferences={data.preferences}
            saving={savingPreferences}
            onSave={(patch) => settings.preferences.mutate(patch)}
          />

          <ApiKeysSection
            keys={data.apiKeys}
            issuedToken={issuedToken}
            creating={settings.newApiKey.isPending}
            busy={settings.revokeKey.isPending || settings.removeKey.isPending}
            onCreate={(input) =>
              settings.newApiKey.mutate(input, {
                onSuccess: (result) => setIssuedToken(result.token),
              })
            }
            onRevoke={(id) => settings.revokeKey.mutate(id)}
            onDelete={(id) => {
              setIssuedToken(null);
              settings.removeKey.mutate(id);
            }}
          />

          <SessionsSection
            sessions={data.sessions}
            busy={settings.endSession.isPending || settings.endOtherSessions.isPending}
            onRevoke={(id) => settings.endSession.mutate(id)}
            onRevokeOthers={() => settings.endOtherSessions.mutate()}
          />

          <ConnectionsSection
            accounts={data.connectedAccounts}
            email={data.security.email}
            busy={settings.connect.isPending || settings.disconnect.isPending}
            onConnect={(provider) =>
              settings.connect.mutate({
                provider,
                accountEmail: data.security.email,
                accountLabel: data.profile.fullName,
              })
            }
            onDisconnect={(provider) => settings.disconnect.mutate(provider)}
          />

          <AuditSection />

          <DangerSection
            exporting={settings.exportData.isPending}
            deleting={settings.deleteAccount.isPending}
            onExport={() => settings.exportData.mutate()}
            onSignOut={handleSignOut}
            onDelete={handleDelete}
          />
        </div>
      </div>
    </PageShell>
  );
}

function browserName(userAgent: string): string {
  if (/Edg\//.test(userAgent)) return "Edge";
  if (/OPR\//.test(userAgent)) return "Opera";
  if (/Chrome\//.test(userAgent)) return "Chrome";
  if (/Safari\//.test(userAgent)) return "Safari";
  if (/Firefox\//.test(userAgent)) return "Firefox";
  return "Browser";
}
