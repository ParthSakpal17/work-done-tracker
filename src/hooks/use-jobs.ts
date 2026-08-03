import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import type { JobRecord, JobVersionRecord, Paginated } from "@/lib/dto";
import { errorMessage } from "@/lib/format";
import {
  analyzeJobDraft,
  createJobDescription,
  deleteJobDescription,
  duplicateJobDescription,
  enrichJobDescription,
  restoreJobVersion,
  setJobArchived,
  setJobFavorite,
  updateJobDescription,
} from "@/lib/jobs.functions";
import { JOBS_KEY, jobVersionsQuery, jobsQuery } from "@/lib/queries";
import {
  jobListQuerySchema,
  type JobDescriptionInput,
  type JobInsights,
  type JobListQuery,
  type UpdateJobDescriptionInput,
} from "@/lib/schemas";

const listKey = [JOBS_KEY, "list"];

function invalidateJobs(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: [JOBS_KEY] });
}

function patchCachedJob(queryClient: QueryClient, id: string, patch: Partial<JobRecord>): void {
  queryClient.setQueriesData<Paginated<JobRecord>>({ queryKey: listKey }, (current) =>
    current
      ? {
          ...current,
          items: current.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }
      : current,
  );
}

function removeCachedJob(queryClient: QueryClient, id: string): void {
  queryClient.setQueriesData<Paginated<JobRecord>>({ queryKey: listKey }, (current) =>
    current
      ? {
          ...current,
          items: current.items.filter((item) => item.id !== id),
          total: Math.max(0, current.total - 1),
        }
      : current,
  );
}

function snapshotLists(queryClient: QueryClient) {
  return queryClient.getQueriesData<Paginated<JobRecord>>({ queryKey: listKey });
}

export const defaultJobQuery: JobListQuery = jobListQuerySchema.parse({});

/** Job list view state: search, filters, sort, pagination. */
export function useJobs(initial: Partial<JobListQuery> = {}) {
  const [query, setQuery] = useState<JobListQuery>(
    jobListQuerySchema.parse({ ...defaultJobQuery, ...initial }),
  );

  const result: UseQueryResult<Paginated<JobRecord>> = useQuery(jobsQuery(query));

  const update = useCallback(
    (patch: Partial<JobListQuery>, resetPage = true) =>
      setQuery((current) =>
        jobListQuerySchema.parse({ ...current, ...patch, ...(resetPage ? { page: 1 } : {}) }),
      ),
    [],
  );

  const isFiltered = useMemo(
    () =>
      query.search.length > 0 ||
      query.employmentType !== "all" ||
      query.experienceLevel !== "all" ||
      query.favoritesOnly ||
      query.status !== "active",
    [query],
  );

  return {
    query,
    setSearch: (search: string) => update({ search }),
    setEmploymentType: (employmentType: JobListQuery["employmentType"]) => update({ employmentType }),
    setExperienceLevel: (experienceLevel: JobListQuery["experienceLevel"]) =>
      update({ experienceLevel }),
    setFavoritesOnly: (favoritesOnly: boolean) => update({ favoritesOnly }),
    setStatus: (status: JobListQuery["status"]) => update({ status }),
    setSort: (sort: JobListQuery["sort"]) => update({ sort }),
    setPage: (page: number) => update({ page }, false),
    reset: () => setQuery(jobListQuerySchema.parse({})),
    isFiltered,
    result,
  };
}

export function useCreateJob(onCreated?: (job: JobRecord) => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: JobDescriptionInput) => createJobDescription({ data: input }),
    onSuccess: async (job) => {
      await invalidateJobs(queryClient);
      toast.success("Job saved", { description: job.title });
      onCreated?.(job);
    },
    onError: (error) => toast.error("Couldn't save job", { description: errorMessage(error) }),
  });
}

export function useUpdateJob(onUpdated?: (job: JobRecord) => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateJobDescriptionInput) => updateJobDescription({ data: input }),
    onSuccess: async (job) => {
      await invalidateJobs(queryClient);
      toast.success("Job updated", { description: `Version ${job.version} saved` });
      onUpdated?.(job);
    },
    onError: (error) => toast.error("Couldn't update job", { description: errorMessage(error) }),
  });
}

export function useDeleteJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteJobDescription({ data: { id } }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const snapshot = snapshotLists(queryClient);
      removeCachedJob(queryClient, id);
      return { snapshot };
    },
    onError: (error, _id, context) => {
      context?.snapshot.forEach(([key, value]) => queryClient.setQueryData(key, value));
      toast.error("Couldn't delete", { description: errorMessage(error) });
    },
    onSuccess: () => toast.success("Job deleted"),
    onSettled: () => invalidateJobs(queryClient),
  });
}

export function useDuplicateJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => duplicateJobDescription({ data: { id } }),
    onSuccess: async (job) => {
      await invalidateJobs(queryClient);
      toast.success("Job duplicated", { description: job.title });
    },
    onError: (error) => toast.error("Couldn't duplicate", { description: errorMessage(error) }),
  });
}

export function useToggleJobFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, value }: { id: string; value: boolean }) =>
      setJobFavorite({ data: { id, value } }),
    onMutate: async ({ id, value }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const snapshot = snapshotLists(queryClient);
      patchCachedJob(queryClient, id, { isFavorite: value });
      return { snapshot };
    },
    onError: (error, _vars, context) => {
      context?.snapshot.forEach(([key, value]) => queryClient.setQueryData(key, value));
      toast.error("Couldn't update favourite", { description: errorMessage(error) });
    },
    onSettled: () => invalidateJobs(queryClient),
  });
}

export function useToggleJobArchived() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, value }: { id: string; value: boolean }) =>
      setJobArchived({ data: { id, value } }),
    onMutate: async ({ id, value }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const snapshot = snapshotLists(queryClient);
      patchCachedJob(queryClient, id, { isArchived: value });
      return { snapshot };
    },
    onError: (error, _vars, context) => {
      context?.snapshot.forEach(([key, value]) => queryClient.setQueryData(key, value));
      toast.error("Couldn't update job", { description: errorMessage(error) });
    },
    onSuccess: (job) =>
      toast.success(job.isArchived ? "Job archived" : "Job restored from archive"),
    onSettled: () => invalidateJobs(queryClient),
  });
}

/** AI summary + keywords for a saved job. */
export function useEnrichJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => enrichJobDescription({ data: { id } }),
    onSuccess: async (job) => {
      await invalidateJobs(queryClient);
      toast.success("AI summary ready", {
        description: `${job.keywords.length} keywords extracted.`,
      });
    },
    onError: (error) => toast.error("AI enrichment failed", { description: errorMessage(error) }),
  });
}

/** AI structuring for an unsaved draft in the form. */
export function useAnalyzeJobDraft(onInsights?: (insights: JobInsights) => void) {
  return useMutation({
    mutationFn: (input: { title: string; description: string }) =>
      analyzeJobDraft({ data: input }),
    onSuccess: (insights) => {
      toast.success("Draft analysed", {
        description: `${insights.keywords.length} keywords and ${insights.required_skills.length} required skills found.`,
      });
      onInsights?.(insights);
    },
    onError: (error) => toast.error("Couldn't analyse draft", { description: errorMessage(error) }),
  });
}

/** Version history for one job, plus restore. */
export function useJobVersions(jobId: string | null) {
  const queryClient = useQueryClient();

  const result: UseQueryResult<JobVersionRecord[]> = useQuery({
    ...jobVersionsQuery(jobId ?? ""),
    enabled: jobId !== null,
  });

  const restore = useMutation({
    mutationFn: ({ id, versionId }: { id: string; versionId: string }) =>
      restoreJobVersion({ data: { id, versionId } }),
    onSuccess: async (job) => {
      await invalidateJobs(queryClient);
      toast.success("Version restored", { description: `Now at version ${job.version}` });
    },
    onError: (error) => toast.error("Couldn't restore version", { description: errorMessage(error) }),
  });

  return { result, restore };
}
