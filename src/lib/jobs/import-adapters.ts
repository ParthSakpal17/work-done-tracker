/**
 * Import adapters. Each external provider (LinkedIn, Indeed, …) maps its own
 * payload shape into the canonical `JobDescriptionInput`, so the service layer
 * never learns provider specifics.
 */
import { plainTextToHtml, sanitizeRichText } from "@/lib/jobs/rich-text";
import {
  jobDescriptionSchema,
  type EmploymentType,
  type ExperienceLevel,
  type JobDescriptionInput,
  type JobSource,
} from "@/lib/schemas";

export type ExternalJobPayload = {
  externalId?: string | null;
  title?: string | null;
  company?: string | null;
  location?: string | null;
  descriptionHtml?: string | null;
  descriptionText?: string | null;
  employmentType?: string | null;
  experienceLevel?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  salaryPeriod?: string | null;
  url?: string | null;
};

export type JobImportAdapter = {
  readonly source: JobSource;
  readonly label: string;
  toInput(payload: ExternalJobPayload): JobDescriptionInput;
};

const EMPLOYMENT_ALIASES: Record<string, EmploymentType> = {
  full_time: "full_time",
  fulltime: "full_time",
  "full-time": "full_time",
  f: "full_time",
  part_time: "part_time",
  parttime: "part_time",
  "part-time": "part_time",
  contract: "contract",
  contractor: "contract",
  temporary: "temporary",
  temp: "temporary",
  internship: "internship",
  intern: "internship",
  volunteer: "volunteer",
};

const LEVEL_ALIASES: Record<string, ExperienceLevel> = {
  internship: "internship",
  entry_level: "entry",
  entry: "entry",
  associate: "associate",
  mid_senior_level: "mid",
  mid: "mid",
  midlevel: "mid",
  senior: "senior",
  lead: "lead",
  director: "director",
  executive: "executive",
};

function key(value: string | null | undefined): string {
  return (value ?? "").toLowerCase().replace(/\s+/g, "_");
}

function baseInput(payload: ExternalJobPayload, source: JobSource): JobDescriptionInput {
  const description = payload.descriptionHtml
    ? sanitizeRichText(payload.descriptionHtml)
    : plainTextToHtml(payload.descriptionText ?? "");

  return jobDescriptionSchema.parse({
    title: payload.title ?? "",
    company: payload.company ?? "",
    description,
    location: payload.location ?? "",
    employmentType: EMPLOYMENT_ALIASES[key(payload.employmentType)] ?? "unspecified",
    experienceLevel: LEVEL_ALIASES[key(payload.experienceLevel)] ?? "unspecified",
    minExperienceYears: null,
    education: "",
    salaryMin: payload.salaryMin ?? null,
    salaryMax: payload.salaryMax ?? null,
    salaryCurrency: payload.salaryCurrency ?? "USD",
    salaryPeriod: (["hour", "day", "week", "month", "year"] as const).includes(
      key(payload.salaryPeriod) as "year",
    )
      ? (key(payload.salaryPeriod) as "year")
      : "year",
    requiredSkills: [],
    preferredSkills: [],
    responsibilities: [],
    source,
    sourceUrl: payload.url ?? null,
    externalId: payload.externalId ?? null,
  });
}

export const linkedInJobAdapter: JobImportAdapter = {
  source: "linkedin",
  label: "LinkedIn",
  toInput: (payload) => baseInput(payload, "linkedin"),
};

export const indeedJobAdapter: JobImportAdapter = {
  source: "indeed",
  label: "Indeed",
  toInput: (payload) => baseInput(payload, "indeed"),
};

export const jobImportAdapters: Record<string, JobImportAdapter> = {
  linkedin: linkedInJobAdapter,
  indeed: indeedJobAdapter,
};

export function getJobImportAdapter(source: string): JobImportAdapter | null {
  return jobImportAdapters[source.toLowerCase()] ?? null;
}
