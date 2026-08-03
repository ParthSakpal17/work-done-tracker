import { useCallback, useEffect, useRef, useState } from "react";

export type VirtualWindow = {
  /** First index to render. */
  start: number;
  /** Exclusive end index to render. */
  end: number;
  /** Total scrollable height in px. */
  totalHeight: number;
  /** Offset of the first rendered row. */
  offsetTop: number;
};

/**
 * Minimal fixed-height virtualizer for a scroll container.
 * Dependency-free so the list stays portable across backends and bundlers.
 */
export function useVirtualList({
  count,
  rowHeight,
  viewportHeight,
  overscan = 4,
}: {
  count: number;
  rowHeight: number;
  viewportHeight: number;
  overscan?: number;
}): { ref: (node: HTMLElement | null) => void; window: VirtualWindow } {
  const [scrollTop, setScrollTop] = useState(0);
  const nodeRef = useRef<HTMLElement | null>(null);

  const onScroll = useCallback(() => {
    if (nodeRef.current) setScrollTop(nodeRef.current.scrollTop);
  }, []);

  const ref = useCallback(
    (node: HTMLElement | null) => {
      nodeRef.current?.removeEventListener("scroll", onScroll);
      nodeRef.current = node;
      node?.addEventListener("scroll", onScroll, { passive: true });
      setScrollTop(node?.scrollTop ?? 0);
    },
    [onScroll],
  );

  useEffect(() => {
    const node = nodeRef.current;
    return () => node?.removeEventListener("scroll", onScroll);
  }, [onScroll]);

  const visible = Math.ceil(viewportHeight / rowHeight);
  const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const end = Math.min(count, start + visible + overscan * 2);

  return {
    ref,
    window: {
      start,
      end,
      totalHeight: count * rowHeight,
      offsetTop: start * rowHeight,
    },
  };
}
