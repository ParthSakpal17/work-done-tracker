import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { SEVERITY_ORDER } from "@/lib/analysis/scorecard";
import type { WeakSection } from "@/lib/schemas";

const severityTone: Record<WeakSection["severity"], string> = {
  high: "bg-destructive/12 text-destructive border-destructive/25",
  medium: "bg-warning/15 text-warning border-warning/30",
  low: "bg-muted text-muted-foreground border-border",
};

/** Resume sections that undermine the application, worst first. */
export function WeakSectionList({
  sections,
  emptyLabel,
}: {
  sections: WeakSection[];
  emptyLabel: string;
}) {
  if (sections.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  const ordered = [...sections].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );

  return (
    <ul className="space-y-3">
      {ordered.map((section, index) => (
        <li key={`${section.section}-${index}`} className="flex gap-3 rounded-xl border border-border p-3">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-foreground">{section.section}</span>
              <Badge variant="outline" className={severityTone[section.severity]}>
                {section.severity}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{section.issue}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Simple positive/negative bullet list used for strengths and weaknesses. */
export function InsightList({
  items,
  tone,
  emptyLabel,
}: {
  items: string[];
  tone: "positive" | "negative";
  emptyLabel: string;
}) {
  if (items.length === 0) {
    return <p className="py-4 text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  const Icon = tone === "positive" ? CheckCircle2 : XCircle;

  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className="flex gap-2 text-sm text-muted-foreground">
          <Icon
            className={tone === "positive" ? "mt-0.5 size-4 shrink-0 text-success" : "mt-0.5 size-4 shrink-0 text-destructive"}
            aria-hidden="true"
          />
          <span className="text-foreground/90">{item}</span>
        </li>
      ))}
    </ul>
  );
}
