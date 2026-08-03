import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/hooks/use-auth";
import { profileQuery } from "@/lib/queries";

/**
 * Shared page chrome for authenticated routes. Safe to use inside pending and
 * error boundaries because it never suspends.
 */
export function PageShell({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const { user } = useAuth();
  const { data: profile } = useQuery(profileQuery);

  return (
    <AppShell
      title={title}
      {...(description ? { description } : {})}
      {...(actions ? { actions } : {})}
      profile={{
        fullName: profile?.fullName ?? "",
        email: user?.email ?? "",
        isAdmin: profile?.isAdmin ?? false,
      }}
    >
      {children}
    </AppShell>
  );
}
