import { HistoryCard } from "@/components/history/history-item";
import type { HistoryRowActions } from "@/components/history/history-actions";
import { Button } from "@/components/ui/button";
import type { AnalysisRecord } from "@/lib/dto";

/** Card gallery view of the same records. */
export function HistoryGrid({
  items,
  selected,
  onSelect,
  actions,
  hasNextPage = false,
  isFetchingNextPage = false,
  onLoadMore,
}: {
  items: AnalysisRecord[];
  selected: string[];
  onSelect: (id: string) => void;
  actions: HistoryRowActions;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  onLoadMore?: () => void;
}) {
  return (
    <div className="space-y-3">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((record) => (
          <li key={record.id}>
            <HistoryCard
              record={record}
              selected={selected.includes(record.id)}
              onSelect={onSelect}
              actions={actions}
            />
          </li>
        ))}
      </ul>

      {onLoadMore && hasNextPage ? (
        <div className="flex justify-center py-2">
          <Button variant="outline" disabled={isFetchingNextPage} onClick={onLoadMore}>
            {isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
