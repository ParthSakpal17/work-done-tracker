import { queryOptions } from "@tanstack/react-query";

import { listAnalyses, getPlanUsage } from "@/lib/analyses.functions";
import { listJobDescriptions } from "@/lib/jobs.functions";
import { getMyProfile } from "@/lib/profile.functions";
import { listResumes } from "@/lib/resumes.functions";
import { getAdminOverview, listAdminUsers } from "@/lib/admin.functions";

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

export const adminOverviewQuery = queryOptions({
  queryKey: ["admin", "overview"],
  queryFn: () => getAdminOverview(),
});

export const adminUsersQuery = queryOptions({
  queryKey: ["admin", "users"],
  queryFn: () => listAdminUsers(),
});
