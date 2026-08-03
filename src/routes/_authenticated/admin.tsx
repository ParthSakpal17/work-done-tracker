import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";

import { CardsSkeleton, EmptyState, ErrorState, ListSkeleton } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/format";
import { adminOverviewQuery, adminUsersQuery } from "@/lib/queries";

const TITLE = "Admin — ResumeRank AI";
const DESCRIPTION = "Platform usage, subscribers and user activity.";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
  pendingComponent: () => (
    <PageShell title="Admin" description={DESCRIPTION}>
      <CardsSkeleton count={4} />
    </PageShell>
  ),
  errorComponent: ({ error }) => (
    <PageShell title="Admin" description={DESCRIPTION}>
      <ErrorState title="Admin access required" error={error} />
    </PageShell>
  ),
});

function AdminPage() {
  const overview = useQuery(adminOverviewQuery);
  const users = useQuery(adminUsersQuery);

  return (
    <PageShell title="Admin" description={DESCRIPTION}>
      {overview.isPending ? (
        <CardsSkeleton count={4} />
      ) : overview.isError ? (
        <ErrorState
          title="Admin access required"
          error={overview.error}
          onRetry={() => overview.refetch()}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="Users" value={overview.data.totalUsers} />
          <Stat label="Paid subscribers" value={overview.data.paidSubscribers} />
          <Stat label="Resumes" value={overview.data.totalResumes} />
          <Stat label="Analyses" value={overview.data.totalAnalyses} />
          <Stat label="Analyses (30 days)" value={overview.data.analysesLast30Days} />
          <Stat label="Average ATS score" value={overview.data.averageScore} />
        </div>
      )}

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Users</CardTitle>
          <CardDescription>Most recent sign-ups first.</CardDescription>
        </CardHeader>
        <CardContent>
          {users.isPending ? (
            <ListSkeleton rows={4} />
          ) : users.isError ? (
            <ErrorState error={users.error} onRetry={() => users.refetch()} />
          ) : users.data.length === 0 ? (
            <EmptyState
              icon={<ShieldCheck className="size-5" aria-hidden="true" />}
              title="No users yet"
              description="New sign-ups will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Roles</TableHead>
                    <TableHead className="text-right">Analyses</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.data.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.fullName || "—"}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(user.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {user.plan} · {user.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="space-x-1">
                        {user.roles.map((role) => (
                          <Badge key={role} variant="secondary" className="capitalize">
                            {role}
                          </Badge>
                        ))}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{user.analysisCount}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </PageShell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="surface-panel p-4">
      <p className="font-display text-2xl font-bold text-foreground">{value.toLocaleString()}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
