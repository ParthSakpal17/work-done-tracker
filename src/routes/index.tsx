import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  FileSearch,
  Gauge,
  ListChecks,
  Lock,
  Sparkles,
  Upload,
} from "lucide-react";

import { BrandMark } from "@/components/brand-mark";
import { ScoreBar, ScoreRing } from "@/components/score";
import { ThemeToggle } from "@/components/theme-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ResumeRank AI — Score your resume against any job" },
      {
        name: "description",
        content:
          "Upload a resume, paste a job description, and get an ATS match score with keyword gaps and specific fixes in seconds.",
      },
      { property: "og:title", content: "ResumeRank AI — Score your resume against any job" },
      {
        property: "og:description",
        content:
          "Upload a resume, paste a job description, and get an ATS match score with keyword gaps and specific fixes in seconds.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

const steps = [
  {
    icon: Upload,
    title: "Upload your resume",
    body: "PDF or DOCX, up to 10MB. Files are stored privately and only you can read them.",
  },
  {
    icon: FileSearch,
    title: "Paste the job description",
    body: "Any role, any company. Save descriptions so you can re-test after each edit.",
  },
  {
    icon: ListChecks,
    title: "Get a fix-it report",
    body: "An ATS score, keyword gaps, and prioritised rewrites you can apply immediately.",
  },
];

const features = [
  {
    title: "Real ATS-style scoring",
    body: "Separate scores for keywords, skills, experience and education, weighted the way recruiters actually screen.",
  },
  {
    title: "Keyword gap analysis",
    body: "See exactly which terms from the posting are missing from your resume — and which ones already land.",
  },
  {
    title: "Prioritised suggestions",
    body: "Every recommendation names the specific gap and the edit to make. No generic advice.",
  },
  {
    title: "Downloadable PDF reports",
    body: "Export any analysis as a clean PDF to track progress or share with a coach.",
  },
  {
    title: "History and re-runs",
    body: "Keep every analysis, compare scores over time, and prove your edits are working.",
  },
  {
    title: "Private by default",
    body: "Row-level security on every record and short-lived signed links for file access.",
  },
];

function LandingPage() {
  const { isAuthenticated, loading } = useAuth();
  const appHref = isAuthenticated ? "/dashboard" : "/auth";

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <BrandMark />
          <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
            <a href="#how-it-works" className="text-sm text-muted-foreground hover:text-foreground">
              How it works
            </a>
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground">
              Features
            </a>
            <a href="#pricing" className="text-sm text-muted-foreground hover:text-foreground">
              Pricing
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {loading ? (
              <div className="h-9 w-28 animate-pulse rounded-md bg-muted" />
            ) : isAuthenticated ? (
              <Button asChild size="sm">
                <Link to="/dashboard">Open app</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                  <Link to="/auth">Sign in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/auth" search={{ mode: "signup" }}>
                    Get started
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden border-b border-border">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_18%_0%,color-mix(in_oklab,var(--color-primary)_18%,transparent),transparent)]"
          />
          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <Badge variant="secondary" className="mb-5 gap-1.5">
                <Sparkles className="size-3.5" aria-hidden="true" />
                AI resume scoring
              </Badge>
              <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Stop guessing why your{" "}
                <span className="text-gradient-brand">resume gets ignored</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                ResumeRank AI reads your resume against a specific job description and returns an
                ATS-style match score, the keywords you're missing, and the exact edits that will
                move the needle.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link to={appHref}>
                    {isAuthenticated ? "Open dashboard" : "Analyse my resume free"}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <a href="#how-it-works">See how it works</a>
                </Button>
              </div>
              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
                  3 free analyses / month
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
                  No credit card
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Lock className="size-4 text-success" aria-hidden="true" />
                  Private storage
                </li>
              </ul>
            </div>

            <Card className="shadow-xl">
              <CardHeader className="pb-3">
                <CardDescription>Sample report</CardDescription>
                <CardTitle className="text-lg">Senior Frontend Engineer</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-5">
                  <ScoreRing score={82} size={124} label="ATS score" />
                  <div className="space-y-1">
                    <p className="font-display text-base font-semibold text-foreground">
                      Strong match
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Add 3 missing keywords to clear most automated screens.
                    </p>
                  </div>
                </div>
                <div className="space-y-3">
                  <ScoreBar label="Keywords" score={78} />
                  <ScoreBar label="Skills" score={88} />
                  <ScoreBar label="Experience" score={84} />
                  <ScoreBar label="Education" score={65} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {["TypeScript", "Design systems", "Playwright"].map((keyword) => (
                    <Badge key={keyword} variant="outline" className="border-destructive/30 text-destructive">
                      {keyword}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <section id="how-it-works" className="border-b border-border py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Three steps to a better resume
            </h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              No templates, no rewrites you didn't ask for. Just a clear read on where you stand for
              the job you actually want.
            </p>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {steps.map((step, index) => (
                <div key={step.title} className="surface-panel p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
                      <step.icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-display text-sm font-semibold text-muted-foreground">
                      Step {index + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="border-b border-border bg-muted/40 py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Built for people who apply a lot
            </h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div key={feature.title} className="surface-panel p-6">
                  <Gauge className="size-5 text-primary" aria-hidden="true" />
                  <h3 className="mt-4 font-display text-base font-semibold text-foreground">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {feature.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="pricing" className="py-16 sm:py-20">
          <div className="mx-auto w-full max-w-4xl px-4 sm:px-6">
            <h2 className="text-center font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Simple pricing
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-center text-muted-foreground">
              Start free. Upgrade when you're applying seriously.
            </p>
            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardDescription>Free</CardDescription>
                  <CardTitle className="font-display text-3xl">
                    $0
                    <span className="text-sm font-normal text-muted-foreground"> / month</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {["3 analyses per month", "Full keyword gap report", "PDF export", "Analysis history"].map(
                      (item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                          {item}
                        </li>
                      ),
                    )}
                  </ul>
                  <Button asChild variant="outline" className="w-full">
                    <Link to={appHref}>Get started free</Link>
                  </Button>
                </CardContent>
              </Card>

              <Card className="border-primary/40 ring-1 ring-primary/20">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardDescription>Pro</CardDescription>
                    <Badge>Most popular</Badge>
                  </div>
                  <CardTitle className="font-display text-3xl">
                    $12
                    <span className="text-sm font-normal text-muted-foreground"> / month</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {[
                      "Unlimited analyses",
                      "Unlimited saved job descriptions",
                      "Priority AI processing",
                      "Everything in Free",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Button asChild className="w-full">
                    <Link to={isAuthenticated ? "/billing" : "/auth"}>Upgrade to Pro</Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <BrandMark />
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} ResumeRank AI. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
