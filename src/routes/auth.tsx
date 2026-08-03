import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage } from "@/lib/format";
import { emailPasswordSchema, resetRequestSchema, signUpSchema } from "@/lib/schemas";

const searchSchema = z.object({
  mode: z.enum(["signin", "signup", "reset"]).optional(),
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: searchSchema,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "Sign in — ResumeRank AI" },
      {
        name: "description",
        content: "Sign in or create your ResumeRank AI account to score resumes against real jobs.",
      },
      { property: "og:title", content: "Sign in — ResumeRank AI" },
      {
        property: "og:description",
        content: "Sign in or create your ResumeRank AI account to score resumes against real jobs.",
      },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "reset";

/** Only same-origin relative paths may be used as a post-auth destination. */
function safeRedirect(value: string | undefined) {
  if (!value) return "/dashboard";
  if (!value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  return value;
}

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>(search.mode ?? "signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<"email" | "google" | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  const destination = safeRedirect(search.redirect);

  useEffect(() => {
    setErrors({});
    setCheckEmail(false);
  }, [mode]);

  const handleGoogle = async () => {
    setPending("google");
    // Persist the destination BEFORE the provider redirect unloads this page.
    window.sessionStorage.setItem("resumerank-post-auth", destination);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/auth-callback`,
      });
      if (result.error) {
        toast.error(errorMessage(result.error, "Google sign-in failed"));
        setPending(null);
        return;
      }
      if (result.redirected) return;
      navigate({ to: destination, replace: true });
    } catch (error) {
      toast.error(errorMessage(error, "Google sign-in failed"));
      setPending(null);
    }
  };


  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});

    if (mode === "reset") {
      const parsed = resetRequestSchema.safeParse({ email });
      if (!parsed.success) {
        setErrors(fieldErrors(parsed.error));
        return;
      }
      setPending("email");
      const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setPending(null);
      if (error) {
        toast.error(errorMessage(error, "Could not send the reset email"));
        return;
      }
      toast.success("Check your email for a password reset link.");
      setMode("signin");
      return;
    }

    if (mode === "signup") {
      const parsed = signUpSchema.safeParse({ fullName, email, password });
      if (!parsed.success) {
        setErrors(fieldErrors(parsed.error));
        return;
      }
      setPending("email");
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: `${window.location.origin}${destination}`,
          data: { full_name: parsed.data.fullName },
        },
      });
      setPending(null);
      if (error) {
        toast.error(errorMessage(error, "Could not create your account"));
        return;
      }
      if (!data.session) {
        setCheckEmail(true);
        return;
      }
      navigate({ to: destination, replace: true });
      return;
    }

    const parsed = emailPasswordSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setPending("email");
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    setPending(null);
    if (error) {
      toast.error(errorMessage(error, "Incorrect email or password"));
      return;
    }
    navigate({ to: destination, replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-muted/40">
      <header className="flex h-16 items-center justify-between px-4 sm:px-6">
        <BrandMark />
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="space-y-3">
            {mode === "reset" ? (
              <>
                <CardTitle className="font-display text-xl">Reset your password</CardTitle>
                <CardDescription>
                  We'll email you a secure link to choose a new password.
                </CardDescription>
              </>
            ) : (
              <>
                <Tabs value={mode} onValueChange={(value) => setMode(value as Mode)}>
                  <TabsList className="w-full">
                    <TabsTrigger value="signin" className="flex-1">
                      Sign in
                    </TabsTrigger>
                    <TabsTrigger value="signup" className="flex-1">
                      Create account
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
                <CardDescription>
                  {mode === "signin"
                    ? "Welcome back. Sign in to run a new analysis."
                    : "Get 3 free resume analyses every month."}
                </CardDescription>
              </>
            )}
          </CardHeader>

          <CardContent className="space-y-5">
            {checkEmail ? (
              <div className="space-y-4 rounded-lg border border-border bg-background p-4 text-center">
                <p className="font-display text-base font-semibold text-foreground">
                  Confirm your email
                </p>
                <p className="text-sm text-muted-foreground">
                  We sent a confirmation link to <span className="font-medium">{email}</span>. Click
                  it to activate your account, then sign in.
                </p>
                <Button variant="outline" className="w-full" onClick={() => setMode("signin")}>
                  Back to sign in
                </Button>
              </div>
            ) : (
              <>
                {mode !== "reset" ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={handleGoogle}
                      disabled={pending !== null}
                    >
                      {pending === "google" ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <GoogleIcon />
                      )}
                      Continue with Google
                    </Button>
                    <div className="flex items-center gap-3">
                      <Separator className="flex-1" />
                      <span className="text-xs uppercase tracking-wide text-muted-foreground">
                        or
                      </span>
                      <Separator className="flex-1" />
                    </div>
                  </>
                ) : null}

                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  {mode === "signup" ? (
                    <Field label="Full name" error={errors["fullName"]}>
                      <Input
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        autoComplete="name"
                        maxLength={120}
                        placeholder="Alex Morgan"
                      />
                    </Field>
                  ) : null}

                  <Field label="Email" error={errors["email"]}>
                    <Input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="email"
                      maxLength={255}
                      placeholder="you@example.com"
                    />
                  </Field>

                  {mode !== "reset" ? (
                    <Field label="Password" error={errors["password"]}>
                      <Input
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        autoComplete={mode === "signup" ? "new-password" : "current-password"}
                        maxLength={72}
                        placeholder="At least 8 characters"
                      />
                    </Field>
                  ) : null}

                  <Button type="submit" className="w-full" disabled={pending !== null}>
                    {pending === "email" ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : null}
                    {mode === "signin"
                      ? "Sign in"
                      : mode === "signup"
                        ? "Create account"
                        : "Send reset link"}
                  </Button>
                </form>

                <div className="text-center text-sm text-muted-foreground">
                  {mode === "reset" ? (
                    <button
                      type="button"
                      className="font-medium text-primary hover:underline"
                      onClick={() => setMode("signin")}
                    >
                      Back to sign in
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="font-medium text-primary hover:underline"
                      onClick={() => setMode("reset")}
                    >
                      Forgot your password?
                    </button>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </main>

      <footer className="py-6 text-center text-xs text-muted-foreground">
        <Link to="/" className="hover:text-foreground">
          ← Back to home
        </Link>
      </footer>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

function fieldErrors(error: z.ZodError) {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}
