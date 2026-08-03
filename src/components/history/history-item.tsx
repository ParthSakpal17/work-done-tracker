import { Link } from "@tanstack/react-router";
import { FileText, Sparkles } from "lucide-react";

import { HistoryActions, type HistoryRowActions } from "@/components/history/history-actions";
import { ScoreChip, scoreLabel } from "@/components/score";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import type { AnalysisRecord } from "@/lib/dto";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export type HistoryItemProps = {
  record: AnalysisRecord;
  selected: boolean;
  onSelect: (id: string) => void;
  actions: HistoryRowActions;
};

/** Dense row used by the timeline view. Fixed height keeps virtualization exact. */
export function HistoryRow({ record, selected, onSelect, actions }: HistoryItemProps) {
  return (
    <Card
      className={cn(
        "transition-colors hover:border-primary/40",
        selected && "border-primary/60 bg-primary/[0.03]",
      )}
    >
      <CardContent className="flex items-center gap-3 py-3">
        <Checkbox
          checked={selected}
          onCheckedChange={() => onSelect(record.id)}
          aria-label={`Select analysis for ${record.jobTitle}`}
        />
        <Link
          to="/analysis/$analysisId"
          params={{ analysisId: record.id }}
          className="min-w-0 flex-1"
        >
          <p className="truncate font-medium text-foreground">{record.jobTitle}</p>
          <p className="truncate text-xs text-muted-foreground">
            {record.resumeName} · {formatDateTime(record.createdAt)}
          </p>
        </Link>
        <ScoreChip score={record.atsScore} className="hidden sm:inline-flex" />
        <HistoryActions record={record} actions={actions} />
      </CardContent>
    </Card>
  );
}

/** Rich card used by the grid view. */
export function HistoryCard({ record, selected, onSelect, actions }: HistoryItemProps) {
  return (
    <Card
      className={cn(
        "flex h-full flex-col transition-colors hover:border-primary/40",
        selected && "border-primary/60 bg-primary/[0.03]",
      )}
    >
      <CardContent className="flex flex-1 flex-col gap-3 py-4">
        <div className="flex items-start gap-2">
          <Checkbox
            checked={selected}
            onCheckedChange={() => onSelect(record.id)}
            aria-label={`Select analysis for ${record.jobTitle}`}
            className="mt-1"
          />
          <Link
            to="/analysis/$analysisId"
            params={{ analysisId: record.id }}
            className="min-w-0 flex-1"
          >
            <p className="line-clamp-2 font-display font-semibold text-foreground">
              {record.jobTitle}
            </p>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              {formatDateTime(record.createdAt)}
            </p>
          </Link>
          <HistoryActions record={record} actions={actions} />
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <FileText className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{record.resumeName}</span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {scoreLabel(record.atsScore)}
          </span>
          <ScoreChip score={record.atsScore} />
        </div>
      </CardContent>
    </Card>
  );
}
