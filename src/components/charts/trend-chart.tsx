import type { ChartSeries } from "@/components/charts/chart-types";
import { cn } from "@/lib/utils";

/**
 * Reusable single-series line chart for 0–100 values over time. Used for the
 * ATS score trend on the report timeline.
 */
export function TrendChart({
  series,
  height = 160,
  className,
}: {
  series: ChartSeries;
  height?: number;
  className?: string;
}) {
  const points = series.points;
  if (points.length === 0) return null;

  const width = 640;
  const padX = 28;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const x = (index: number) =>
    points.length === 1 ? padX + innerW / 2 : padX + (innerW * index) / (points.length - 1);
  const y = (value: number) => padY + innerH * (1 - Math.min(100, Math.max(0, value)) / 100);

  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.value)}`).join(" ");
  const area = `${path} L${x(points.length - 1)},${padY + innerH} L${x(0)},${padY + innerH} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn("h-auto w-full", className)}
      role="img"
      aria-label={`${series.label}: ${points.map((p) => `${p.label} ${p.value}`).join(", ")}`}
    >
      {[0, 25, 50, 75, 100].map((tick) => (
        <g key={tick}>
          <line
            x1={padX}
            x2={width - padX}
            y1={y(tick)}
            y2={y(tick)}
            className="stroke-border"
            strokeWidth={1}
          />
          <text
            x={4}
            y={y(tick)}
            dominantBaseline="middle"
            className="fill-muted-foreground text-[9px]"
          >
            {tick}
          </text>
        </g>
      ))}

      {points.length > 1 ? <path d={area} className="fill-primary/12" /> : null}
      <path d={path} fill="none" className="stroke-primary" strokeWidth={2.5} strokeLinecap="round" />

      {points.map((point, index) => (
        <g key={point.key}>
          <circle cx={x(index)} cy={y(point.value)} r={4} className="fill-primary" />
          <text
            x={x(index)}
            y={height - 2}
            textAnchor="middle"
            className="fill-muted-foreground text-[9px]"
          >
            {point.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
