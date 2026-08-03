import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  FileText,
  History,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { ScoreChip, ScoreRing, scoreLabel } from "@/components/score";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { formatDateTime } from "@/lib/format";
import { analysesQuery, planUsageQuery, profileQuery, resumeOptionsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — ResumeRank AI" },
      {
        name: "description",
        content: "Your resume match scores, monthly usage and recent AI analyses at a glance.",
      },
      { property: "og:title", content: "Dashboard — ResumeRank AI" },
      {
        property: "og:description",
        content: "Your resume match scores, monthly usage and recent AI analyses at a glance.",
      },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(profileQuery),
      context.queryClient.ensureQueryData(planUsageQuery),
      context.queryClient.ensureQueryData(analysesQuery),
      context.queryClient.ensureQueryData(resumeOptionsQuery),
    ]),
  component: DashboardPage,
});

function DashboardPage() {
  const { user } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: plan } = useSuspenseQuery(planUsageQuery);
  const { data: analyses } = useSuspenseQuery(analysesQuery);
  const { data: resumes } = useSuspenseQuery(resumeOptionsQuery);

  const latest = analyses[0];
  const best = analyses.reduce((max, item) => Math.max(max, item.atsScore), 0);
  const average = analyses.length
    ? Math.round(analyses.reduce((sum, item) => sum + item.atsScore, 0) / analyses.length)
    : 0;
  const firstName = (profile.fullName || user.email || "").split(/[\s@]/)[0];

  return (
    <AppShell
      title={firstName ? `Welcome back, ${firstName}` : "Dashboard"}
      description="Score a resume against a job description and see exactly what to fix."
      profile={{ fullName: profile.fullName, email: user.email ?? "", isAdmin: profile.isAdmin }}
      actions={
        <Button asChild>
          <Link to="/analyze">
            <Sparkles className="size-4" aria-hidden="true" />
            New analysis
          </Link>
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Latest match</CardTitle>
            <CardDescription>
              {latest
                ? `${latest.resumeName} vs ${latest.jobTitle}`
                : "Run your first analysis to see a score here."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {latest ? (
              <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
                <ScoreRing score={latest.atsScore} label="ATS score" />
                <div className="min-w-0 flex-1 space-y-3">
                  <p className="font-display text-lg font-semibold text-foreground">
                    {scoreLabel(latest.atsScore)}
                  </p>
                  <p className="text-sm leading-relaxed text-muted-foreground">{latest.summary}</p>
                  <Button asChild variant="secondary" size="sm">
                    <Link to="/analysis/$analysisId" params={{ analysisId: latest.id }}>
                      View full report
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-border p-6">
                <p className="text-sm text-muted-foreground">
                  Upload a resume, paste a job description, and get an ATS score with keyword gaps
                  and concrete fixes in about 20 seconds.
                </p>
                <Button asChild>
                  <Link to="/analyze">
                    <Sparkles className="size-4" aria-hidden="true" />
                    Run your first analysis
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>This month</CardDescription>
              <CardTitle className="font-display text-2xl">
                {plan.limit === null
                  ? `${plan.analysesUsed} analyses`
                  : `${plan.analysesUsed} / ${plan.limit}`}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {plan.limit === null ? (
                <p className="text-sm text-muted-foreground">
                  Unlimited analyses on the {plan.plan} plan.
                </p>
              ) : (
                <>
                  <Progress value={(plan.analysesUsed / plan.limit) * 100} />
                  <p className="text-sm text-muted-foreground">
                    {plan.remaining} left on the free plan this month.
                  </p>
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link to="/billing">Upgrade to Pro</Link>
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <StatCard icon={TrendingUp} label="Best score" value={analyses.length ? `${best}` : "—"} />
            <StatCard icon={History} label="Average" value={analyses.length ? `${average}` : "—"} />
            <StatCard icon={FileText} label="Resumes" value={`${resumes.total}`} />
            <StatCard icon={Sparkles} label="Analyses" value={`${analyses.length}`} />
          </div>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Recent analyses</CardTitle>
            <CardDescription>Your five most recent reports.</CardDescription>
          </div>
          {analyses.length ? (
            <Button asChild variant="ghost" size="sm">
              <Link to="/history">View all</Link>
            </Button>
          ) : null}
        </CardHeader>
        <CardContent>
          {analyses.length ? (
            <ul className="divide-y divide-border">
              {analyses.slice(0, 5).map((item) => (
                <li key={item.id}>
                  <Link
                    to="/analysis/$analysisId"
                    params={{ analysisId: item.id }}
                    className="flex items-center gap-3 py-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{item.jobTitle}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.resumeName} · {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                    <ScoreChip score={item.atsScore} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">No analyses yet.</p>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof TrendingUp;
  label: string;
  value: string;
}) {
  return (
    <div className="surface-panel p-4">
      <Icon className="size-4 text-primary" aria-hidden="true" />
      <p className="mt-2 font-display text-xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
