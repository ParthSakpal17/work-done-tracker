import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { CardsSkeleton, ErrorState, SuccessState } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import { ThemeToggle } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { errorMessage, formatDate } from "@/lib/format";
import { updateMyProfile } from "@/lib/profile.functions";
import { profileQuery } from "@/lib/queries";
import { profileSchema } from "@/lib/schemas";
import { signOutCleanly } from "@/lib/sign-out";

const TITLE = "Settings — ResumeRank AI";
const DESCRIPTION = "Manage your profile, appearance and account.";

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
      <CardsSkeleton count={2} />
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
  const { user } = useAuth();
  const profile = useQuery(profileQuery);

  const [fullName, setFullName] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (profile.data) setFullName(profile.data.fullName);
  }, [profile.data]);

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
      toast.success("Profile updated");
    },
    onError: (error) => setFormError(errorMessage(error)),
  });

  const handleSignOut = async () => {
    await signOutCleanly(queryClient);
    navigate({ to: "/auth", replace: true });
  };

  return (
    <PageShell title="Settings" description={DESCRIPTION}>
      {profile.isPending ? (
        <CardsSkeleton count={2} />
      ) : profile.isError ? (
        <ErrorState error={profile.error} onRetry={() => profile.refetch()} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>
                Member since {formatDate(profile.data.createdAt)}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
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
                <Input id="email" value={user?.email ?? ""} readOnly disabled />
                <p className="text-xs text-muted-foreground">
                  Email changes aren't supported yet.
                </p>
              </div>

              {formError ? <ErrorState error={formError} title="Couldn't save" /> : null}
              {save.isSuccess && !formError ? <SuccessState title="Profile saved" /> : null}

              <Button disabled={save.isPending} onClick={() => save.mutate()}>
                {save.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
                Save changes
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Switch between light and dark mode.</CardDescription>
              </CardHeader>
              <CardContent>
                <ThemeToggle />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Account</CardTitle>
                <CardDescription>Sign out of this device.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" onClick={handleSignOut}>
                  <LogOut className="size-4" aria-hidden="true" />
                  Sign out
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </PageShell>
  );
}
