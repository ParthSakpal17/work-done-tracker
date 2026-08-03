import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Reusable keyword/skill chip list with an explicit empty state. */
export function TermList({
  terms,
  tone,
  emptyLabel,
  limit,
  className,
}: {
  terms: string[];
  tone: string;
  emptyLabel: string;
  limit?: number;
  className?: string;
}) {
  if (terms.length === 0) {
    return <p className="py-4 text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  const visible = limit ? terms.slice(0, limit) : terms;
  const overflow = terms.length - visible.length;

  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {visible.map((term) => (
        <Badge key={term} variant="outline" className={cn("font-normal", tone)}>
          {term}
        </Badge>
      ))}
      {overflow > 0 ? (
        <Badge variant="outline" className="font-normal text-muted-foreground">
          +{overflow} more
        </Badge>
      ) : null}
    </div>
  );
}

export const TERM_TONE = {
  matched: "bg-success/12 text-success border-success/25",
  missing: "bg-destructive/10 text-destructive border-destructive/25",
  neutral: "bg-muted text-muted-foreground border-border",
} as const;
