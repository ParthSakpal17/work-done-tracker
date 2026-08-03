import { useCallback, useEffect, useMemo, useState } from "react";

import { buildChecklist, type ChecklistItem } from "@/lib/analysis/checklist";
import type { AnalysisRecord } from "@/lib/dto";

const storageKey = (analysisId: string) => `resumerank:checklist:${analysisId}`;

function readStored(analysisId: string): string[] {
  try {
    const raw = window.localStorage.getItem(storageKey(analysisId));
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Checklist state for one analysis. Derives items from the analysis and keeps
 * completion progress on the device (read after hydration to stay SSR-safe).
 */
export function useImprovementChecklist(analysis: AnalysisRecord) {
  const items: ChecklistItem[] = useMemo(() => buildChecklist(analysis), [analysis]);
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    setDone(readStored(analysis.id));
  }, [analysis.id]);

  const persist = useCallback(
    (next: string[]) => {
      setDone(next);
      try {
        window.localStorage.setItem(storageKey(analysis.id), JSON.stringify(next));
      } catch {
        /* storage unavailable — progress stays in memory */
      }
    },
    [analysis.id],
  );

  const toggle = useCallback(
    (id: string) =>
      persist(done.includes(id) ? done.filter((item) => item !== id) : [...done, id]),
    [done, persist],
  );

  const reset = useCallback(() => persist([]), [persist]);

  const known = new Set(items.map((item) => item.id));
  const doneCount = done.filter((id) => known.has(id)).length;

  return {
    items,
    isDone: (id: string) => done.includes(id),
    toggle,
    reset,
    doneCount,
    percent: items.length === 0 ? 0 : Math.round((doneCount / items.length) * 100),
  };
}
