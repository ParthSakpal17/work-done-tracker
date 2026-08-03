import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  deleteAnalyses,
  deleteAnalysis,
  duplicateAnalysis,
  exportAnalyses,
  getAnalysisReport,
  rerunAnalysis,
  setAnalysisFavorite,
} from "@/lib/analyses.functions";
import type { AnalysisRecord, Paginated } from "@/lib/dto";
import { downloadBase64, downloadText, errorMessage, fileSlug } from "@/lib/format";
import { ANALYSES_KEY, analysesInfiniteQuery, analysesPageQuery } from "@/lib/queries";
import { analysisListQuerySchema, type AnalysisListQuery } from "@/lib/schemas";

export type HistoryView = "timeline" | "grid";
export type HistoryPaging = "pages" | "scroll";

type Page = Paginated<AnalysisRecord>;

const rootKey = [ANALYSES_KEY];

function invalidate(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: rootKey });
}

/** Patches a record in every cached page shape (paged + infinite). */
function patchCached(queryClient: QueryClient, id: string, patch: Partial<AnalysisRecord>): void {
  const apply = (page: Page): Page => ({
    ...page,
    items: page.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
  });

  queryClient.setQueriesData<Page>({ queryKey: [ANALYSES_KEY, "list"] }, (current) =>
    current ? apply(current) : current,
  );
  queryClient.setQueriesData<InfiniteData<Page>>(
    { queryKey: [ANALYSES_KEY, "infinite"] },
    (current) => (current ? { ...current, pages: current.pages.map(apply) } : current),
  );
}

function removeCached(queryClient: QueryClient, ids: string[]): void {
  const idSet = new Set(ids);
  const apply = (page: Page): Page => {
    const items = page.items.filter((item) => !idSet.has(item.id));
    return { ...page, items, total: Math.max(0, page.total - (page.items.length - items.length)) };
  };

  queryClient.setQueriesData<Page>({ queryKey: [ANALYSES_KEY, "list"] }, (current) =>
    current ? apply(current) : current,
  );
  queryClient.setQueriesData<InfiniteData<Page>>(
    { queryKey: [ANALYSES_KEY, "infinite"] },
    (current) => (current ? { ...current, pages: current.pages.map(apply) } : current),
  );
}

export const defaultHistoryQuery: AnalysisListQuery = analysisListQuerySchema.parse({});

/**
 * History view state: search, filters, date range, paging mode, selection and
 * every row/bulk action. Business rules live in the service layer — this hook
 * only owns view state and cache bookkeeping.
 */
export function useHistory(initial: Partial<AnalysisListQuery> = {}) {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState<AnalysisListQuery>(
    analysisListQuerySchema.parse({ ...defaultHistoryQuery, ...initial }),
  );
  const [view, setView] = useState<HistoryView>("timeline");
  const [paging, setPaging] = useState<HistoryPaging>("pages");
  const [selected, setSelected] = useState<string[]>([]);

  const paged = useQuery({ ...analysesPageQuery(query), enabled: paging === "pages" });
  const infinite = useInfiniteQuery({
    ...analysesInfiniteQuery(query),
    enabled: paging === "scroll",
  });

  const items = useMemo<AnalysisRecord[]>(() => {
    if (paging === "pages") return paged.data?.items ?? [];
    return (infinite.data?.pages ?? []).flatMap((page) => page.items);
  }, [paging, paged.data, infinite.data]);

  const total = (paging === "pages" ? paged.data?.total : infinite.data?.pages[0]?.total) ?? 0;
  const pageCount = paged.data?.pageCount ?? 1;
  const isPending = paging === "pages" ? paged.isPending : infinite.isPending;
  const isFetching = paging === "pages" ? paged.isFetching : infinite.isFetching;
  const isError = paging === "pages" ? paged.isError : infinite.isError;
  const error = paging === "pages" ? paged.error : infinite.error;
  const refetch = useCallback(() => {
    if (paging === "pages") void paged.refetch();
    else void infinite.refetch();
  }, [paging, paged, infinite]);

  /** Any filter change resets to page one so results stay predictable. */
  const update = useCallback((patch: Partial<AnalysisListQuery>) => {
    setQuery((current) =>
      analysisListQuerySchema.parse({
        ...current,
        ...patch,
        page: patch.page ?? (Object.keys(patch).some((key) => key !== "page") ? 1 : current.page),
      }),
    );
  }, []);

  const reset = useCallback(() => setQuery(defaultHistoryQuery), []);

  const hasFilters = useMemo(
    () =>
      Boolean(
        query.search ||
          query.resumeId ||
          query.jobDescriptionId ||
          query.favoritesOnly ||
          query.from ||
          query.to,
      ),
    [query],
  );

  /* --------------------------------- selection -------------------------------- */

  const toggleSelected = useCallback((id: string) => {
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }, []);
  const clearSelection = useCallback(() => setSelected([]), []);
  const selectAllVisible = useCallback(
    () => setSelected(items.map((item) => item.id)),
    [items],
  );

  /* --------------------------------- mutations -------------------------------- */

  const favorite = useMutation({
    mutationFn: (input: { id: string; isFavorite: boolean }) =>
      setAnalysisFavorite({ data: input }),
    onMutate: (input) => patchCached(queryClient, input.id, { isFavorite: input.isFavorite }),
    onError: (mutationError, input) => {
      patchCached(queryClient, input.id, { isFavorite: !input.isFavorite });
      toast.error("Couldn't update", { description: errorMessage(mutationError) });
    },
    onSuccess: () => invalidate(queryClient),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteAnalysis({ data: { id } }),
    onMutate: (id) => removeCached(queryClient, [id]),
    onError: (mutationError) => {
      void invalidate(queryClient);
      toast.error("Couldn't delete", { description: errorMessage(mutationError) });
    },
    onSuccess: async () => {
      clearSelection();
      await invalidate(queryClient);
      toast.success("Analysis deleted");
    },
  });

  const removeMany = useMutation({
    mutationFn: (ids: string[]) => deleteAnalyses({ data: { ids } }),
    onMutate: (ids) => removeCached(queryClient, ids),
    onError: (mutationError) => {
      void invalidate(queryClient);
      toast.error("Couldn't delete the selection", { description: errorMessage(mutationError) });
    },
    onSuccess: async (_result, ids) => {
      clearSelection();
      await invalidate(queryClient);
      toast.success(`${ids.length} ${ids.length === 1 ? "analysis" : "analyses"} deleted`);
    },
  });

  const duplicate = useMutation({
    mutationFn: (id: string) => duplicateAnalysis({ data: { id } }),
    onSuccess: async () => {
      await invalidate(queryClient);
      toast.success("Analysis duplicated");
    },
    onError: (mutationError) =>
      toast.error("Couldn't duplicate", { description: errorMessage(mutationError) }),
  });

  const rerun = useMutation({
    mutationFn: (id: string) => rerunAnalysis({ data: { id } }),
    onSuccess: async (record) => {
      await invalidate(queryClient);
      await queryClient.invalidateQueries({ queryKey: ["plan-usage"] });
      toast.success("Re-ran the analysis", { description: `New ATS score: ${record.atsScore}` });
    },
    onError: (mutationError) =>
      toast.error("Couldn't re-run", { description: errorMessage(mutationError) }),
  });

  const exportSelection = useMutation({
    mutationFn: async (ids: string[]) => {
      const records = await exportAnalyses({ data: { ids } });
      downloadText(
        JSON.stringify({ exportedAt: new Date().toISOString(), analyses: records }, null, 2),
        `resumerank-analyses-${records.length}.json`,
      );
      return records.length;
    },
    onSuccess: (count) => toast.success(`Exported ${count} ${count === 1 ? "record" : "records"}`),
    onError: (mutationError) =>
      toast.error("Export failed", { description: errorMessage(mutationError) }),
  });

  const downloadSelection = useMutation({
    mutationFn: async (ids: string[]) => {
      // Reports are generated one at a time so a single failure is attributable.
      for (const id of ids) {
        const file = await getAnalysisReport({ data: { id } });
        downloadBase64(file.base64, file.fileName);
      }
      return ids.length;
    },
    onSuccess: (count) => toast.success(`Downloaded ${count} ${count === 1 ? "PDF" : "PDFs"}`),
    onError: (mutationError) =>
      toast.error("Download failed", { description: errorMessage(mutationError) }),
  });

  const downloadOne = useMutation({
    mutationFn: async (record: AnalysisRecord) => {
      const file = await getAnalysisReport({ data: { id: record.id } });
      downloadBase64(file.base64, file.fileName || `${fileSlug(record.jobTitle)}.pdf`);
    },
    onError: (mutationError) =>
      toast.error("Download failed", { description: errorMessage(mutationError) }),
  });

  return {
    query,
    update,
    reset,
    hasFilters,
    view,
    setView,
    paging,
    setPaging,
    items,
    total,
    pageCount,
    isPending,
    isFetching,
    isError,
    error,
    refetch,
    hasNextPage: infinite.hasNextPage,
    isFetchingNextPage: infinite.isFetchingNextPage,
    fetchNextPage: infinite.fetchNextPage,
    selected,
    toggleSelected,
    clearSelection,
    selectAllVisible,
    favorite,
    remove,
    removeMany,
    duplicate,
    rerun,
    exportSelection,
    downloadSelection,
    downloadOne,
  };
}

export type UseHistory = ReturnType<typeof useHistory>;
