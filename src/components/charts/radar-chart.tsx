import type { ChartDatum } from "@/components/charts/chart-types";
import { cn } from "@/lib/utils";

function polar(cx: number, cy: number, radius: number, index: number, count: number) {
  const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
  return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
}

/**
 * Reusable radar/spider chart for 0–100 dimensions. Purely presentational and
 * dependency-free so it renders identically in print and on screen.
 */
export function RadarChart({
  data,
  size = 300,
  className,
  title = "Score radar",
}: {
  data: ChartDatum[];
  size?: number;
  className?: string;
  title?: string;
}) {
  if (data.length < 3) return null;

  const center = size / 2;
  const radius = center - 42;
  const rings = [0.25, 0.5, 0.75, 1];

  const points = data
    .map((datum, index) => {
      const clamped = Math.min(100, Math.max(0, datum.value)) / 100;
      const { x, y } = polar(center, center, radius * clamped, index, data.length);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className={cn("h-auto w-full max-w-[340px]", className)}
      role="img"
      aria-label={`${title}: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}
    >
      {rings.map((ring) => (
        <polygon
          key={ring}
          points={data
            .map((_, index) => {
              const { x, y } = polar(center, center, radius * ring, index, data.length);
              return `${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(" ")}
          fill="none"
          className="stroke-border"
          strokeWidth={1}
        />
      ))}

      {data.map((datum, index) => {
        const { x, y } = polar(center, center, radius, index, data.length);
        return (
          <line
            key={datum.key}
            x1={center}
            y1={center}
            x2={x}
            y2={y}
            className="stroke-border"
            strokeWidth={1}
          />
        );
      })}

      <polygon points={points} className="fill-primary/20 stroke-primary" strokeWidth={2} />

      {data.map((datum, index) => {
        const clamped = Math.min(100, Math.max(0, datum.value)) / 100;
        const dot = polar(center, center, radius * clamped, index, data.length);
        const label = polar(center, center, radius + 22, index, data.length);
        return (
          <g key={`${datum.key}-label`}>
            <circle cx={dot.x} cy={dot.y} r={3.5} className="fill-primary" />
            <text
              x={label.x}
              y={label.y}
              textAnchor={
                label.x > center + 4 ? "start" : label.x < center - 4 ? "end" : "middle"
              }
              dominantBaseline="middle"
              className="fill-muted-foreground text-[9px] font-medium"
            >
              {datum.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
