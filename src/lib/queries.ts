import { queryOptions } from "@tanstack/react-query";

import { getAdminOverview, listAdminUsers } from "@/lib/admin.functions";
import { getAnalysis, getPlanUsage, listAnalyses } from "@/lib/analyses.functions";
import { listJobDescriptions } from "@/lib/jobs.functions";
import { getMyProfile } from "@/lib/profile.functions";
import { listResumes } from "@/lib/resumes.functions";

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: () => getMyProfile(),
});

export const planUsageQuery = queryOptions({
  queryKey: ["plan-usage"],
  queryFn: () => getPlanUsage(),
});

export const resumesQuery = queryOptions({
  queryKey: ["resumes"],
  queryFn: () => listResumes(),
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
