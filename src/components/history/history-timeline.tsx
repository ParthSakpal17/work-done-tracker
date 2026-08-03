import { useEffect, useRef } from "react";

import { HistoryRow } from "@/components/history/history-item";
import type { HistoryRowActions } from "@/components/history/history-actions";
import { Button } from "@/components/ui/button";
import { useVirtualList } from "@/hooks/use-virtual-list";
import type { AnalysisRecord } from "@/lib/dto";

const ROW_HEIGHT = 84;
const VIEWPORT = 620;
/** Below this count the plain list is cheaper than a virtualized one. */
const VIRTUALIZE_FROM = 20;

type TimelineProps = {
  items: AnalysisRecord[];
  selected: string[];
  onSelect: (id: string) => void;
  actions: HistoryRowActions;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  onLoadMore?: () => void;
};

/**
 * Chronological timeline. Virtualizes long lists inside a scroll container and
 * auto-loads the next page when the sentinel becomes visible.
 */
export function HistoryTimeline({
  items,
  selected,
  onSelect,
  actions,
  hasNextPage = false,
  isFetchingNextPage = false,
  onLoadMore,
}: TimelineProps) {
  const virtualize = items.length >= VIRTUALIZE_FROM;
  const { ref, window: slice } = useVirtualList({
    count: items.length,
    rowHeight: ROW_HEIGHT,
    viewportHeight: VIEWPORT,
  });

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !onLoadMore || !hasNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !isFetchingNextPage) onLoadMore();
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [onLoadMore, hasNextPage, isFetchingNextPage]);

  const rows = virtualize ? items.slice(slice.start, slice.end) : items;

  const list = (
    <ol className="space-y-2" aria-label="Analysis timeline">
      {rows.map((record) => (
        <li key={record.id} style={virtualize ? { height: ROW_HEIGHT - 8 } : undefined}>
          <HistoryRow
            record={record}
            selected={selected.includes(record.id)}
            onSelect={onSelect}
            actions={actions}
          />
        </li>
      ))}
    </ol>
  );

  return (
    <div className="space-y-3">
      {virtualize ? (
        <div
          ref={ref}
          className="max-h-[620px] overflow-y-auto pr-1"
          role="region"
          aria-label="Scrollable analysis timeline"
        >
          <div style={{ height: slice.totalHeight, position: "relative" }}>
            <div style={{ transform: `translateY(${slice.offsetTop}px)` }}>{list}</div>
          </div>
        </div>
      ) : (
        list
      )}

      {onLoadMore ? (
        <div ref={sentinelRef} className="flex justify-center py-2">
          {hasNextPage ? (
            <Button variant="outline" disabled={isFetchingNextPage} onClick={onLoadMore}>
              {isFetchingNextPage ? "Loading…" : "Load more"}
            </Button>
          ) : (
            <p className="text-xs text-muted-foreground">That's every analysis.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
