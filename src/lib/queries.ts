import { queryOptions } from "@tanstack/react-query";

import { getAdminOverview, listAdminUsers } from "@/lib/admin.functions";
import { getAnalysis, getPlanUsage, listAnalyses } from "@/lib/analyses.functions";
import { listJobDescriptions } from "@/lib/jobs.functions";
import { getMyProfile } from "@/lib/profile.functions";
import { getResumePreviewData, listResumes } from "@/lib/resumes.functions";
import { resumeListQuerySchema, type ResumeListQuery } from "@/lib/schemas";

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

export const jobsQuery = queryOptions({
  queryKey: ["job-descriptions"],
  queryFn: () => listJobDescriptions(),
});

export const analysesQuery = queryOptions({
  queryKey: ["analyses"],
  queryFn: () => listAnalyses(),
});

export const analysisQuery = (id: string) =>
  queryOptions({
    queryKey: ["analyses", id],
    queryFn: () => getAnalysis({ data: { id } }),
  });

export const adminOverviewQuery = queryOptions({
  queryKey: ["admin", "overview"],
  queryFn: () => getAdminOverview(),
});

export const adminUsersQuery = queryOptions({
  queryKey: ["admin", "users"],
  queryFn: () => listAdminUsers(),
});
