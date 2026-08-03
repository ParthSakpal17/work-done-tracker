import { cn } from "@/lib/utils";

export type ScoreBand = "strong" | "moderate" | "weak";

export function scoreBand(score: number): ScoreBand {
  if (score >= 75) return "strong";
  if (score >= 50) return "moderate";
  return "weak";
}

export function scoreLabel(score: number) {
  const band = scoreBand(score);
  if (band === "strong") return "Strong match";
  if (band === "moderate") return "Partial match";
  return "Weak match";
}

const bandText: Record<ScoreBand, string> = {
  strong: "text-success",
  moderate: "text-warning",
  weak: "text-destructive",
};

const bandStroke: Record<ScoreBand, string> = {
  strong: "stroke-success",
  moderate: "stroke-warning",
  weak: "stroke-destructive",
};

const bandChip: Record<ScoreBand, string> = {
  strong: "bg-success/12 text-success border-success/25",
  moderate: "bg-warning/15 text-warning border-warning/30",
  weak: "bg-destructive/12 text-destructive border-destructive/25",
};

export function ScoreChip({ score, className }: { score: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        bandChip[scoreBand(score)],
        className,
      )}
    >
      {score}
      <span className="font-normal opacity-80">/100</span>
    </span>
  );
}

export function ScoreRing({
  score,
  size = 148,
  label,
  className,
}: {
  score: number;
  size?: number;
  label?: string;
  className?: string;
}) {
  const stroke = Math.max(6, Math.round(size * 0.075));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(100, Math.max(0, score)) / 100);
  const band = scoreBand(score);

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`${label ?? "Match score"}: ${score} out of 100`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className={cn(bandStroke[band], "transition-[stroke-dashoffset] duration-700 ease-out")}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={cn("font-display font-bold leading-none", bandText[band])}
          style={{ fontSize: size * 0.28 }}
        >
          {score}
        </span>
        <span className="mt-1 text-[0.6875rem] font-medium uppercase tracking-wide text-muted-foreground">
          {label ?? "of 100"}
        </span>
      </div>
    </div>
  );
}

export function ScoreBar({
  label,
  score,
  className,
}: {
  label: string;
  score: number;
  className?: string;
}) {
  const band = scoreBand(score);
  const barColor =
    band === "strong" ? "bg-success" : band === "moderate" ? "bg-warning" : "bg-destructive";

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <span className={cn("text-sm font-semibold tabular-nums", bandText[band])}>{score}</span>
      </div>
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={label}
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-700 ease-out", barColor)}
          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
        />
      </div>
    </div>
  );
}
