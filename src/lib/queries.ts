import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";

import { getAdminOverview, listAdminUsers } from "@/lib/admin.functions";
import {
  getAnalysis,
  getAnalysisDetail,
  getPlanUsage,
  listAnalyses,
  listAnalysisPage,
} from "@/lib/analyses.functions";
import { getBillingOverview } from "@/lib/billing.functions";
import { getJobDescription, listJobDescriptions, listJobVersions } from "@/lib/jobs.functions";
import { getOptimization, listOptimizations } from "@/lib/optimizer.functions";
import { getMyProfile } from "@/lib/profile.functions";

import { getResumePreviewData, listResumes } from "@/lib/resumes.functions";
import { getSettingsOverview, listAuditLog } from "@/lib/settings.functions";
import {
  analysisListQuerySchema,
  auditLogQuerySchema,
  jobListQuerySchema,
  resumeListQuerySchema,
  type AnalysisListQuery,
  type AuditLogQuery,
  type JobListQuery,
  type ResumeListQuery,
} from "@/lib/schemas";

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: () => getMyProfile(),
});

export const planUsageQuery = queryOptions({
  queryKey: ["plan-usage"],
  queryFn: () => getPlanUsage(),
});

export const RESUMES_KEY = "resumes";

/** Paginated / filtered resume list. */
export const resumesQuery = (query: Partial<ResumeListQuery> = {}) => {
  const parsed = resumeListQuerySchema.parse(query);
  return queryOptions({
    queryKey: [RESUMES_KEY, "list", parsed],
    queryFn: () => listResumes({ data: parsed }),
  });
};

/** Simple unpaginated selector list (analyze form, dashboard counts). */
export const resumeOptionsQuery = resumesQuery({ pageSize: 50, sort: "newest" });

export const resumePreviewQuery = (id: string) =>
  queryOptions({
    queryKey: [RESUMES_KEY, "preview", id],
    queryFn: () => getResumePreviewData({ data: { id } }),
  });

export const JOBS_KEY = "job-descriptions";

/** Paginated / filtered job list. */
export const jobsQuery = (query: Partial<JobListQuery> = {}) => {
  const parsed = jobListQuerySchema.parse(query);
  return queryOptions({
    queryKey: [JOBS_KEY, "list", parsed],
    queryFn: () => listJobDescriptions({ data: parsed }),
  });
};

/** Unpaginated selector list (analyze form, dashboard counts). */
export const jobOptionsQuery = jobsQuery({ pageSize: 60, sort: "newest", status: "active" });

export const jobQuery = (id: string) =>
  queryOptions({
    queryKey: [JOBS_KEY, "detail", id],
    queryFn: () => getJobDescription({ data: { id } }),
  });

export const jobVersionsQuery = (id: string) =>
  queryOptions({
    queryKey: [JOBS_KEY, "versions", id],
    queryFn: () => listJobVersions({ data: { id } }),
  });


export const ANALYSES_KEY = "analyses";

/** Paginated / filtered history page. */
export const analysesPageQuery = (query: Partial<AnalysisListQuery> = {}) => {
  const parsed = analysisListQuerySchema.parse(query);
  return queryOptions({
    queryKey: [ANALYSES_KEY, "list", parsed],
    queryFn: () => listAnalysisPage({ data: parsed }),
  });
};

/** Same filters, consumed page-by-page for infinite scrolling. */
export const analysesInfiniteQuery = (query: Partial<AnalysisListQuery> = {}) => {
  const parsed = analysisListQuerySchema.parse({ ...query, page: 1 });
  return infiniteQueryOptions({
    queryKey: [ANALYSES_KEY, "infinite", parsed],
    queryFn: ({ pageParam }) => listAnalysisPage({ data: { ...parsed, page: pageParam } }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.pageCount ? last.page + 1 : undefined),
  });
};

export const analysesQuery = queryOptions({
  queryKey: [ANALYSES_KEY, "all"],
  queryFn: () => listAnalyses(),
});

export const analysisQuery = (id: string) =>
  queryOptions({
    queryKey: ["analyses", id],
    queryFn: () => getAnalysis({ data: { id } }),
  });

export const analysisDetailQuery = (id: string) =>
  queryOptions({
    queryKey: ["analyses", id, "detail"],
    queryFn: () => getAnalysisDetail({ data: { id } }),
    // A missing/foreign report will never succeed — surface the error immediately.
    retry: false,
  });

export const OPTIMIZER_KEY = "optimizations";

export const optimizationsQuery = queryOptions({
  queryKey: [OPTIMIZER_KEY, "list"],
  queryFn: () => listOptimizations(),
});

export const optimizationQuery = (id: string) =>
  queryOptions({
    queryKey: [OPTIMIZER_KEY, "detail", id],
    queryFn: () => getOptimization({ data: { id } }),
    // A missing/foreign session will never succeed — surface it immediately.
    retry: false,
  });

export const adminOverviewQuery = queryOptions({

  queryKey: ["admin", "overview"],
  queryFn: () => getAdminOverview(),
});

export const adminUsersQuery = queryOptions({
  queryKey: ["admin", "users"],
  queryFn: () => listAdminUsers(),
});

export const BILLING_KEY = "billing";

export const billingOverviewQuery = queryOptions({
  queryKey: [BILLING_KEY, "overview"],
  queryFn: () => getBillingOverview(),
});

export const SETTINGS_KEY = "settings";

export const settingsOverviewQuery = queryOptions({
  queryKey: [SETTINGS_KEY, "overview"],
  queryFn: () => getSettingsOverview(),
});

export const auditLogQuery = (query: Partial<AuditLogQuery> = {}) => {
  const parsed = auditLogQuerySchema.parse(query);
  return queryOptions({
    queryKey: [SETTINGS_KEY, "audit", parsed],
    queryFn: () => listAuditLog({ data: parsed }),
  });
};
