import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/hooks/use-auth";
import type { Paginated, ResumePreview, ResumeRecord } from "@/lib/dto";
import { errorMessage } from "@/lib/format";
import { RESUMES_KEY, resumePreviewQuery, resumesQuery } from "@/lib/queries";
import {
  deleteResume,
  duplicateResume,
  registerResume,
  renameResume,
  replaceResumeFile,
  setResumeFavorite,
} from "@/lib/resumes.functions";
import { resumeListQuerySchema, type ResumeListQuery } from "@/lib/schemas";
import { uploadService } from "@/lib/services/upload.service";

const listKey = [RESUMES_KEY, "list"];

function invalidateResumes(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: [RESUMES_KEY] });
}

/** Patches every cached resume page in place — used for optimistic updates. */
function patchCachedResume(
  queryClient: QueryClient,
  id: string,
  patch: Partial<ResumeRecord>,
): void {
  queryClient.setQueriesData<Paginated<ResumeRecord>>({ queryKey: listKey }, (current) =>
    current
      ? {
          ...current,
          items: current.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }
      : current,
  );
}

function removeCachedResume(queryClient: QueryClient, id: string): void {
  queryClient.setQueriesData<Paginated<ResumeRecord>>({ queryKey: listKey }, (current) =>
    current
      ? {
          ...current,
          items: current.items.filter((item) => item.id !== id),
          total: Math.max(0, current.total - 1),
        }
      : current,
  );
}

export const defaultResumeQuery: ResumeListQuery = resumeListQuerySchema.parse({});

/**
 * Resume list state: search, filters, sort and pagination in one place.
 * Business rules stay in the service layer; this only owns view state.
 */
export function useResumes(initial: Partial<ResumeListQuery> = {}) {
  const [query, setQuery] = useState<ResumeListQuery>(
    resumeListQuerySchema.parse({ ...defaultResumeQuery, ...initial }),
  );

  const result: UseQueryResult<Paginated<ResumeRecord>> = useQuery(resumesQuery(query));

  const update = useCallback(
    (patch: Partial<ResumeListQuery>, resetPage = true) =>
      setQuery((current) =>
        resumeListQuerySchema.parse({ ...current, ...patch, ...(resetPage ? { page: 1 } : {}) }),
      ),
    [],
  );

  const isFiltered = useMemo(
    () =>
      query.search.length > 0 || query.fileType !== "all" || query.favoritesOnly,
    [query],
  );

  return {
    query,
    setSearch: (search: string) => update({ search }),
    setFileType: (fileType: ResumeListQuery["fileType"]) => update({ fileType }),
    setFavoritesOnly: (favoritesOnly: boolean) => update({ favoritesOnly }),
    setSort: (sort: ResumeListQuery["sort"]) => update({ sort }),
    setPage: (page: number) => update({ page }, false),
    reset: () => setQuery(resumeListQuerySchema.parse({})),
    isFiltered,
    result,
  };
}

/** Upload a new resume file (validate → storage → register). */
export function useUploadResume(onUploaded?: (resume: ResumeRecord) => void) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (file: File): Promise<ResumeRecord> => {
      if (!user) throw new Error("Your session expired. Please sign in again.");
      const uploaded = await uploadService.upload(file, user.id);
      return registerResume({ data: uploaded });
    },
    onSuccess: async (resume) => {
      await invalidateResumes(queryClient);
      toast.success(`${resume.title} uploaded`, {
        description: `${resume.charCount.toLocaleString()} characters of text extracted.`,
      });
      onUploaded?.(resume);
    },
    onError: (error) => toast.error("Upload failed", { description: errorMessage(error) }),
  });
}

/** Replace the file behind an existing resume, keeping its id and history. */
export function useReplaceResume(onReplaced?: (resume: ResumeRecord) => void) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ id, file }: { id: string; file: File }): Promise<ResumeRecord> => {
      if (!user) throw new Error("Your session expired. Please sign in again.");
      const uploaded = await uploadService.upload(file, user.id);
      return replaceResumeFile({ data: { id, ...uploaded } });
    },
    onSuccess: async (resume) => {
      await invalidateResumes(queryClient);
      toast.success("Resume replaced", { description: `${resume.fileName} is now the active file.` });
      onReplaced?.(resume);
    },
    onError: (error) => toast.error("Replace failed", { description: errorMessage(error) }),
  });
}

export function useDeleteResume() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteResume({ data: { id } }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const snapshot = queryClient.getQueriesData<Paginated<ResumeRecord>>({ queryKey: listKey });
      removeCachedResume(queryClient, id);
      return { snapshot };
    },
    onError: (error, _id, context) => {
      context?.snapshot.forEach(([key, value]) => queryClient.setQueryData(key, value));
      toast.error("Couldn't delete", { description: errorMessage(error) });
    },
    onSuccess: () => toast.success("Resume deleted"),
    onSettled: () => invalidateResumes(queryClient),
  });
}

export function useRenameResume() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) =>
      renameResume({ data: { id, title } }),
    onMutate: async ({ id, title }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const snapshot = queryClient.getQueriesData<Paginated<ResumeRecord>>({ queryKey: listKey });
      patchCachedResume(queryClient, id, { title });
      return { snapshot };
    },
    onError: (error, _vars, context) => {
      context?.snapshot.forEach(([key, value]) => queryClient.setQueryData(key, value));
      toast.error("Couldn't rename", { description: errorMessage(error) });
    },
    onSuccess: () => toast.success("Resume renamed"),
    onSettled: () => invalidateResumes(queryClient),
  });
}

export function useToggleResumeFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, isFavorite }: { id: string; isFavorite: boolean }) =>
      setResumeFavorite({ data: { id, isFavorite } }),
    onMutate: async ({ id, isFavorite }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const snapshot = queryClient.getQueriesData<Paginated<ResumeRecord>>({ queryKey: listKey });
      patchCachedResume(queryClient, id, { isFavorite });
      return { snapshot };
    },
    onError: (error, _vars, context) => {
      context?.snapshot.forEach(([key, value]) => queryClient.setQueryData(key, value));
      toast.error("Couldn't update favourite", { description: errorMessage(error) });
    },
    onSettled: () => invalidateResumes(queryClient),
  });
}

export function useDuplicateResume() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => duplicateResume({ data: { id } }),
    onSuccess: async (resume) => {
      await invalidateResumes(queryClient);
      toast.success("Resume duplicated", { description: resume.title });
    },
    onError: (error) => toast.error("Couldn't duplicate", { description: errorMessage(error) }),
  });
}

/** Preview state: which resume is open, plus its metadata, text and file URL. */
export function useResumePreview() {
  const [openId, setOpenId] = useState<string | null>(null);

  const result: UseQueryResult<ResumePreview> = useQuery({
    ...resumePreviewQuery(openId ?? ""),
    enabled: openId !== null,
  });

  return {
    openId,
    open: (id: string) => setOpenId(id),
    close: () => setOpenId(null),
    result,
  };
}
