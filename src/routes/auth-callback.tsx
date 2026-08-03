import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth-callback")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Signing you in — ResumeRank AI" },
      { name: "description", content: "Completing your ResumeRank AI sign-in." },
      { property: "og:title", content: "Signing you in — ResumeRank AI" },
      { property: "og:description", content: "Completing your ResumeRank AI sign-in." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthCallbackPage,
});

function safeRedirect(value: string | null) {
  if (!value) return "/dashboard";
  if (!value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  return value;
}

function AuthCallbackPage() {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let settled = false;

    const go = () => {
      if (settled) return;
      settled = true;
      const destination = safeRedirect(window.sessionStorage.getItem("resumerank-post-auth"));
      window.sessionStorage.removeItem("resumerank-post-auth");
      navigate({ to: destination, replace: true });
    };

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) go();
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) go();
    });

    const timeout = window.setTimeout(() => {
      if (!settled) setFailed(true);
    }, 8000);

    return () => {
      subscription.subscription.unsubscribe();
      window.clearTimeout(timeout);
    };
  }, [navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-muted/40 px-4 text-center">
      <BrandMark />
      {failed ? (
        <>
          <p className="text-sm text-muted-foreground">
            We couldn't complete the sign-in. Please try again.
          </p>
          <Button onClick={() => navigate({ to: "/auth", replace: true })}>Back to sign in</Button>
        </>
      ) : (
        <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Signing you in…
        </p>
      )}
    </div>
  );
}
