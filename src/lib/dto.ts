/**
 * Typed transport objects shared by the service layer and the UI.
 * Client-safe: types only, no runtime dependencies on server code.
 */
import type { Suggestion } from "@/lib/schemas";

export type ResumeRecord = {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  createdAt: string;
  hasText: boolean;
  charCount: number;
};

export type JobRecord = {
  id: string;
  title: string;
  company: string;
  description: string;
  createdAt: string;
};

export type AnalysisRecord = {
  id: string;
  resumeId: string | null;
  jobDescriptionId: string | null;
  resumeName: string;
  jobTitle: string;
  atsScore: number;
  keywordScore: number;
  skillsScore: number;
  experienceScore: number;
  educationScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: Suggestion[];
  summary: string;
  model: string;
  createdAt: string;
};

export type ProfileRecord = {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  createdAt: string | null;
  isAdmin: boolean;
};

export type PlanState = {
  plan: string;
  status: string;
  currentPeriodEnd: string | null;
  analysesUsed: number;
  limit: number | null;
  remaining: number | null;
  periodStart: string;
};

export type AdminOverview = {
  totalUsers: number;
  totalResumes: number;
  totalAnalyses: number;
  analysesLast30Days: number;
  averageScore: number;
  paidSubscribers: number;
};

export type AdminUserRow = {
  id: string;
  fullName: string;
  createdAt: string;
  roles: string[];
  plan: string;
  status: string;
  analysisCount: number;
};

export type MutationResult = { ok: true };

export type SignedUrlResult = { url: string };

export type ReportFileResult = { base64: string; fileName: string };
