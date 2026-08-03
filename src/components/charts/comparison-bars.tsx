import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils";

export type ComparisonRow = {
  key: string;
  label: string;
  current: number;
  previous: number;
};

/** Signed difference chip. Reused by the compare section and the timeline. */
export function DeltaBadge({ delta, className }: { delta: number; className?: string }) {
  const Icon = delta > 0 ? ArrowUpRight : delta < 0 ? ArrowDownRight : ArrowRight;
  const tone =
    delta > 0
      ? "bg-success/12 text-success border-success/25"
      : delta < 0
        ? "bg-destructive/12 text-destructive border-destructive/25"
        : "bg-muted text-muted-foreground border-border";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold tabular-nums",
        tone,
        className,
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {delta > 0 ? "+" : ""}
      {delta}
    </span>
  );
}

/**
 * Reusable paired-bar comparison. Renders current vs previous values for each
 * dimension with a signed delta.
 */
export function ComparisonBars({ rows, className }: { rows: ComparisonRow[]; className?: string }) {
  return (
    <ul className={cn("space-y-3", className)}>
      {rows.map((row) => {
        const delta = row.current - row.previous;
        return (
          <li key={row.key} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-foreground">{row.label}</span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                {row.previous} → <span className="font-semibold text-foreground">{row.current}</span>
                <DeltaBadge delta={delta} />
              </span>
            </div>
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-muted-foreground/35"
                style={{ width: `${Math.min(100, Math.max(0, row.previous))}%` }}
                aria-hidden="true"
              />
              <div
                className="absolute inset-y-0 left-0 h-full rounded-full bg-primary/80"
                style={{ width: `${Math.min(100, Math.max(0, row.current))}%` }}
                role="progressbar"
                aria-label={row.label}
                aria-valuenow={row.current}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
