import { z } from "zod";

import { appConfig } from "@/config/app.config";
import {
  API_KEY_SCOPE_VALUES,
  CONNECTABLE_PROVIDER_VALUES,
  LANGUAGE_VALUES,
  THEME_VALUES,
} from "@/lib/settings/catalog";

export const MAX_RESUME_BYTES = appConfig.maxResumeBytes;

export const ALLOWED_RESUME_TYPES = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
} as const;

export type ResumeFileType = (typeof ALLOWED_RESUME_TYPES)[keyof typeof ALLOWED_RESUME_TYPES];

export const FREE_PLAN_ANALYSES_PER_MONTH = appConfig.freeAnalysesPerMonth;

export const uuidSchema = z.string().uuid("Invalid identifier");

export const createResumeSchema = z.object({
  storagePath: z.string().min(1).max(400),
  fileName: z.string().trim().min(1, "File name is required").max(200),
  fileType: z.enum(["pdf", "docx"]),
  fileSize: z
    .number()
    .int()
    .positive()
    .max(MAX_RESUME_BYTES, "File must be 10MB or smaller"),
});
export type CreateResumeInput = z.infer<typeof createResumeSchema>;

/** Canonical job taxonomies — shared by forms, filters and import adapters. */
export const EMPLOYMENT_TYPES = [
  "unspecified",
  "full_time",
  "part_time",
  "contract",
  "temporary",
  "internship",
  "volunteer",
] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const EXPERIENCE_LEVELS = [
  "unspecified",
  "internship",
  "entry",
  "associate",
  "mid",
  "senior",
  "lead",
  "director",
  "executive",
] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const SALARY_PERIODS = ["hour", "day", "week", "month", "year"] as const;
export type SalaryPeriod = (typeof SALARY_PERIODS)[number];

/** Where a job came from. Reserved values keep LinkedIn/Indeed imports typed. */
export const JOB_SOURCES = ["manual", "linkedin", "indeed", "import"] as const;
export type JobSource = (typeof JOB_SOURCES)[number];

const skillList = z.array(z.string().trim().min(1).max(80)).max(60).default([]);

export const jobDescriptionSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(160),
  company: z.string().trim().max(160).optional().or(z.literal("")),
  /** Rich text (sanitised HTML) as authored in the editor. */
  description: z
    .string()
    .trim()
    .min(50, "Paste at least 50 characters of the job description")
    .max(40000, "Job description is too long (40,000 characters max)"),
  location: z.string().trim().max(160).default(""),
  employmentType: z.enum(EMPLOYMENT_TYPES).default("unspecified"),
  experienceLevel: z.enum(EXPERIENCE_LEVELS).default("unspecified"),
  minExperienceYears: z.number().int().min(0).max(60).nullable().default(null),
  education: z.string().trim().max(300).default(""),
  salaryMin: z.number().min(0).max(100_000_000).nullable().default(null),
  salaryMax: z.number().min(0).max(100_000_000).nullable().default(null),
  salaryCurrency: z.string().trim().min(1).max(8).default("USD"),
  salaryPeriod: z.enum(SALARY_PERIODS).default("year"),
  requiredSkills: skillList,
  preferredSkills: skillList,
  responsibilities: z.array(z.string().trim().min(1).max(400)).max(40).default([]),
  source: z.enum(JOB_SOURCES).default("manual"),
  sourceUrl: z.string().trim().url("Enter a valid URL").max(600).nullable().default(null),
  externalId: z.string().trim().max(200).nullable().default(null),
});
export type JobDescriptionInput = z.infer<typeof jobDescriptionSchema>;

export const updateJobDescriptionSchema = jobDescriptionSchema.extend({
  id: uuidSchema,
  changeNote: z.string().trim().max(200).default(""),
});
export type UpdateJobDescriptionInput = z.infer<typeof updateJobDescriptionSchema>;

export const JOB_SORTS = ["newest", "oldest", "title_asc", "title_desc"] as const;

export const jobListQuerySchema = z.object({
  search: z.string().trim().max(120).default(""),
  employmentType: z.enum(["all", ...EMPLOYMENT_TYPES]).default("all"),
  experienceLevel: z.enum(["all", ...EXPERIENCE_LEVELS]).default("all"),
  favoritesOnly: z.boolean().default(false),
  /** `active` hides archived jobs, `archived` shows only them. */
  status: z.enum(["active", "archived", "all"]).default("active"),
  sort: z.enum(JOB_SORTS).default("newest"),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(60).default(12),
});
export type JobListQuery = z.infer<typeof jobListQuerySchema>;

export const jobFlagSchema = z.object({ id: uuidSchema, value: z.boolean() });

export const jobEnrichSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(50).max(40000),
});

export const jobVersionRestoreSchema = z.object({ id: uuidSchema, versionId: uuidSchema });

/** AI-extracted structure for a job description. */
export const jobInsightsSchema = z.object({
  summary: z.string(),
  keywords: z.array(z.string()),
  required_skills: z.array(z.string()),
  preferred_skills: z.array(z.string()),
  responsibilities: z.array(z.string()),
  education: z.string(),
  min_experience_years: z.number().int().min(0).max(60).nullable(),
});
export type JobInsights = z.infer<typeof jobInsightsSchema>;


export const runAnalysisSchema = z.object({
  resumeId: uuidSchema,
  jobDescriptionId: uuidSchema,
});

export const suggestionSchema = z.object({
  title: z.string(),
  detail: z.string(),
  priority: z.enum(["high", "medium", "low"]),
});
export type Suggestion = z.infer<typeof suggestionSchema>;

export const weakSectionSchema = z.object({
  section: z.string(),
  issue: z.string(),
  severity: z.enum(["high", "medium", "low"]),
});
export type WeakSection = z.infer<typeof weakSectionSchema>;

/** Every score dimension the scorecard renders, keyed as the AI returns them. */
export const SCORE_KEYS = [
  "ats_score",
  "keyword_score",
  "skills_score",
  "experience_score",
  "education_score",
  "project_score",
  "grammar_score",
  "formatting_score",
  "readability_score",
  "action_verb_score",
] as const;
export type ScoreKey = (typeof SCORE_KEYS)[number];

const score = z.number().int().min(0).max(100);
const textList = z.array(z.string());

/**
 * Provider-agnostic analysis payload. Kept flat and bound-free so any provider
 * (OpenAI, Gemini, Claude, DeepSeek, Ollama) can satisfy it.
 */
export const analysisResultSchema = z.object({
  ats_score: score,
  keyword_score: score,
  skills_score: score,
  experience_score: score,
  education_score: score,
  project_score: score,
  grammar_score: score,
  formatting_score: score,
  readability_score: score,
  action_verb_score: score,
  matched_keywords: textList,
  missing_keywords: textList,
  missing_skills: textList,
  strengths: textList,
  weaknesses: textList,
  weak_sections: z.array(weakSectionSchema),
  suggestions: z.array(suggestionSchema),
  priority_improvements: z.array(suggestionSchema),
  summary: z.string(),
});
export type AnalysisResult = z.infer<typeof analysisResultSchema>;

/* ------------------------------------------------------------- optimizer */

/** AI-driven optimizer operations the user can trigger. */
export const OPTIMIZER_ACTIONS = [
  "rewrite_full",
  "improve_summary",
  "improve_experience",
  "improve_projects",
  "improve_skills",
  "improve_bullets",
  "ats_wording",
  "remove_weak_words",
  "keyword_density",
  "improve_readability",
] as const;
export type OptimizerActionId = (typeof OPTIMIZER_ACTIONS)[number];

/** Every action a stored revision can record, including non-AI provenance. */
export const REVISION_ACTIONS = [...OPTIMIZER_ACTIONS, "base", "manual", "revert"] as const;
export type RevisionAction = (typeof REVISION_ACTIONS)[number];

/** Optional uuid — empty string means "not linked". */
const optionalUuid = z.union([uuidSchema, z.literal("")]).default("");

export const createOptimizationSchema = z.object({
  resumeId: uuidSchema,
  jobDescriptionId: optionalUuid,
  title: z.string().trim().max(160).default(""),
});
export type CreateOptimizationInput = z.infer<typeof createOptimizationSchema>;

export const optimizeSchema = z.object({
  sessionId: uuidSchema,
  action: z.enum(OPTIMIZER_ACTIONS),
  /** Revision to optimise from; defaults to the session's current revision. */
  fromRevisionId: optionalUuid,
  /** How many alternative versions to generate in one run. */
  variants: z.number().int().min(1).max(3).default(1),
  instructions: z.string().trim().max(500).default(""),
});
export type OptimizeInput = z.infer<typeof optimizeSchema>;

export const saveRevisionSchema = z.object({
  sessionId: uuidSchema,
  content: z
    .string()
    .trim()
    .min(50, "A resume needs at least 50 characters")
    .max(60000, "This content is too long to save"),
  label: z.string().trim().max(120).default("Manual edit"),
});
export type SaveRevisionInput = z.infer<typeof saveRevisionSchema>;

export const revisionTargetSchema = z.object({ sessionId: uuidSchema, revisionId: uuidSchema });
export type RevisionTargetInput = z.infer<typeof revisionTargetSchema>;

export const renameOptimizationSchema = z.object({
  id: uuidSchema,
  title: z.string().trim().min(1, "Name is required").max(160),
});

/** AI response shape for one optimizer run. Flat and bound-free by design. */
export const optimizationVariantSchema = z.object({
  label: z.string(),
  content: z.string(),
  changes: z.array(z.string()),
  keywords_added: z.array(z.string()),
  weak_words_removed: z.array(z.string()),
  notes: z.string(),
});
export type OptimizationVariant = z.infer<typeof optimizationVariantSchema>;

export const optimizationResultSchema = z.object({
  variants: z.array(optimizationVariantSchema),
});
export type OptimizationAiResult = z.infer<typeof optimizationResultSchema>;


export const profileSchema = z.object({
  fullName: z.string().trim().max(120).optional().or(z.literal("")),
});

export const emailPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

export const signUpSchema = emailPasswordSchema.extend({
  fullName: z.string().trim().min(2, "Enter your name").max(120),
});

export const resetRequestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
});

export const newPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters").max(72),
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, {
    message: "Passwords do not match",
    path: ["confirm"],
  });

/* ---------------------------------- resumes --------------------------------- */

export const RESUME_SORTS = [
  "newest",
  "oldest",
  "name_asc",
  "name_desc",
  "size_desc",
  "size_asc",
] as const;

export const resumeListQuerySchema = z.object({
  search: z.string().trim().max(120).default(""),
  fileType: z.enum(["all", "pdf", "docx"]).default("all"),
  favoritesOnly: z.boolean().default(false),
  sort: z.enum(RESUME_SORTS).default("newest"),
  page: z.number().int().min(1).max(1000).default(1),
  pageSize: z.number().int().min(1).max(50).default(9),
});
export type ResumeListQuery = z.infer<typeof resumeListQuerySchema>;

export const renameResumeSchema = z.object({
  id: uuidSchema,
  title: z.string().trim().min(1, "Name is required").max(160),
});

export const toggleFavoriteSchema = z.object({ id: uuidSchema, isFavorite: z.boolean() });

export const replaceResumeSchema = createResumeSchema.extend({ id: uuidSchema });
export type ReplaceResumeInput = z.infer<typeof replaceResumeSchema>;

/* --------------------------------- analyses -------------------------------- */

export const ANALYSIS_SORTS = ["newest", "oldest", "score_desc", "score_asc"] as const;
export type AnalysisSort = (typeof ANALYSIS_SORTS)[number];

/** ISO date (yyyy-mm-dd) or an empty string when the bound is unset. */
const dateBound = z
  .string()
  .trim()
  .max(10)
  .regex(/^(\d{4}-\d{2}-\d{2})?$/, "Use the yyyy-mm-dd format")
  .default("");

/** Optional uuid filter — empty string means "any". */
const optionalId = z.union([uuidSchema, z.literal("")]).default("");

export const analysisListQuerySchema = z.object({
  search: z.string().trim().max(120).default(""),
  resumeId: optionalId,
  jobDescriptionId: optionalId,
  favoritesOnly: z.boolean().default(false),
  from: dateBound,
  to: dateBound,
  sort: z.enum(ANALYSIS_SORTS).default("newest"),
  page: z.number().int().min(1).max(1000).default(1),
  pageSize: z.number().int().min(1).max(60).default(12),
});
export type AnalysisListQuery = z.infer<typeof analysisListQuerySchema>;

export const analysisFavoriteSchema = z.object({ id: uuidSchema, isFavorite: z.boolean() });

export const analysisIdsSchema = z.object({
  ids: z.array(uuidSchema).min(1, "Select at least one analysis").max(100),
});

/* ------------------------------------------------------------ billing */

export const PLAN_ID_VALUES = ["free", "pro", "business"] as const;
export const BILLING_INTERVAL_VALUES = ["month", "year"] as const;

export const planSelectionSchema = z.object({
  planId: z.enum(PLAN_ID_VALUES),
  interval: z.enum(BILLING_INTERVAL_VALUES).default("month"),
});
export type PlanSelectionInput = z.infer<typeof planSelectionSchema>;

export const cancelSubscriptionSchema = z.object({
  atPeriodEnd: z.boolean().default(true),
  reason: z.string().trim().max(300).default(""),
});
export type CancelSubscriptionInput = z.infer<typeof cancelSubscriptionSchema>;

export const purchaseCreditsSchema = z.object({
  credits: z.number().int().min(10).max(10000),
});
export type PurchaseCreditsInput = z.infer<typeof purchaseCreditsSchema>;

/* ----------------------------------------------------------- settings */

export const preferencesSchema = z.object({
  theme: z.enum(THEME_VALUES).default("system"),
  language: z.enum(LANGUAGE_VALUES).default("en"),
  timezone: z.string().trim().min(1).max(64).default("UTC"),
  reduceMotion: z.boolean().default(false),
  highContrast: z.boolean().default(false),
  largerText: z.boolean().default(false),
  notifyProductEmails: z.boolean().default(true),
  notifyAnalysisComplete: z.boolean().default(true),
  notifyWeeklySummary: z.boolean().default(false),
  notifyBillingAlerts: z.boolean().default(true),
  notifySecurityAlerts: z.boolean().default(true),
  privacyProfileDiscoverable: z.boolean().default(false),
  privacyUsageAnalytics: z.boolean().default(true),
  privacyAiTraining: z.boolean().default(false),
  privacyRetentionDays: z.number().int().min(30).max(3650).default(365),
});
export type PreferencesInput = z.infer<typeof preferencesSchema>;

export const preferencesPatchSchema = preferencesSchema.partial();
export type PreferencesPatch = z.infer<typeof preferencesPatchSchema>;

export const createApiKeySchema = z.object({
  name: z.string().trim().min(1, "Give the key a name").max(60),
  scopes: z.array(z.enum(API_KEY_SCOPE_VALUES)).min(1, "Pick at least one scope"),
  expiresInDays: z.number().int().min(1).max(730).nullable().default(null),
});
export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;

export const changePasswordSchema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters").max(72),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const registerSessionSchema = z.object({
  sessionToken: z.string().trim().min(6).max(200),
  device: z.string().trim().max(80).default(""),
  browser: z.string().trim().max(80).default(""),
  platform: z.string().trim().max(80).default(""),
});
export type RegisterSessionInput = z.infer<typeof registerSessionSchema>;

export const connectAccountSchema = z.object({
  provider: z.enum(CONNECTABLE_PROVIDER_VALUES),
  accountEmail: z.string().trim().max(200).default(""),
  accountLabel: z.string().trim().max(120).default(""),
});
export type ConnectAccountInput = z.infer<typeof connectAccountSchema>;

export const auditLogQuerySchema = z.object({
  category: z.string().trim().max(40).default(""),
  page: z.number().int().min(1).max(1000).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});
export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>;

export const deleteAccountSchema = z.object({
  confirmation: z.literal("DELETE", {
    errorMap: () => ({ message: 'Type DELETE to confirm' }),
  }),
  reason: z.string().trim().max(300).default(""),
});
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;
