import { Badge } from "@/components/ui/badge";
import { SEVERITY_ORDER } from "@/lib/analysis/scorecard";
import type { Suggestion } from "@/lib/schemas";

const priorityTone: Record<Suggestion["priority"], string> = {
  high: "bg-destructive/12 text-destructive border-destructive/25",
  medium: "bg-warning/15 text-warning border-warning/30",
  low: "bg-muted text-muted-foreground border-border",
};

/** Ordered, prioritised recommendation list. */
export function SuggestionList({
  suggestions,
  emptyLabel,
  numbered = false,
}: {
  suggestions: Suggestion[];
  emptyLabel: string;
  numbered?: boolean;
}) {
  if (suggestions.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  const ordered = [...suggestions].sort(
    (a, b) => SEVERITY_ORDER[a.priority] - SEVERITY_ORDER[b.priority],
  );
  const List = numbered ? "ol" : "ul";

  return (
    <List className="space-y-3">
      {ordered.map((suggestion, index) => (
        <li key={`${suggestion.title}-${index}`} className="surface-panel p-4">
          <div className="flex flex-wrap items-center gap-2">
            {numbered ? (
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {index + 1}
              </span>
            ) : null}
            <span className="font-display text-sm font-semibold text-foreground">
              {suggestion.title}
            </span>
            <Badge variant="outline" className={priorityTone[suggestion.priority]}>
              {suggestion.priority}
            </Badge>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{suggestion.detail}</p>
        </li>
      ))}
    </List>
  );
}
