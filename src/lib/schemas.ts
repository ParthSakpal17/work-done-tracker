import { z } from "zod";

import { appConfig } from "@/config/app.config";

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

export const jobDescriptionSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(160),
  company: z.string().trim().max(160).optional().or(z.literal("")),
  description: z
    .string()
    .trim()
    .min(50, "Paste at least 50 characters of the job description")
    .max(20000, "Job description is too long (20,000 characters max)"),
});
export type JobDescriptionInput = z.infer<typeof jobDescriptionSchema>;

export const updateJobDescriptionSchema = jobDescriptionSchema.extend({ id: uuidSchema });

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

export const analysisResultSchema = z.object({
  ats_score: z.number().int().min(0).max(100),
  keyword_score: z.number().int().min(0).max(100),
  skills_score: z.number().int().min(0).max(100),
  experience_score: z.number().int().min(0).max(100),
  education_score: z.number().int().min(0).max(100),
  matched_keywords: z.array(z.string()).max(60),
  missing_keywords: z.array(z.string()).max(60),
  suggestions: z.array(suggestionSchema).max(12),
  summary: z.string(),
});
export type AnalysisResult = z.infer<typeof analysisResultSchema>;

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
