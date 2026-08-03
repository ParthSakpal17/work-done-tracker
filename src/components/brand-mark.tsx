import { Link } from "@tanstack/react-router";
import { Gauge } from "lucide-react";

import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  showWordmark = true,
  to = "/",
}: {
  className?: string;
  showWordmark?: boolean;
  to?: string;
}) {
  return (
    <Link to={to} className={cn("group inline-flex items-center gap-2.5", className)}>
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-transform group-hover:scale-[1.04]">
        <Gauge className="size-5" aria-hidden="true" />
      </span>
      {showWordmark ? (
        <span className="font-display text-base font-bold tracking-tight text-foreground">
          ResumeRank<span className="text-primary"> AI</span>
        </span>
      ) : null}
    </Link>
  );
}
