import type { EmploymentType, ExperienceLevel, JobSource, SalaryPeriod } from "@/lib/schemas";

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  unspecified: "Unspecified",
  full_time: "Full-time",
  part_time: "Part-time",
  contract: "Contract",
  temporary: "Temporary",
  internship: "Internship",
  volunteer: "Volunteer",
};

export const EXPERIENCE_LEVEL_LABELS: Record<ExperienceLevel, string> = {
  unspecified: "Unspecified",
  internship: "Internship",
  entry: "Entry level",
  associate: "Associate",
  mid: "Mid level",
  senior: "Senior",
  lead: "Lead",
  director: "Director",
  executive: "Executive",
};

export const SALARY_PERIOD_LABELS: Record<SalaryPeriod, string> = {
  hour: "per hour",
  day: "per day",
  week: "per week",
  month: "per month",
  year: "per year",
};

export const JOB_SOURCE_LABELS: Record<JobSource, string> = {
  manual: "Added manually",
  linkedin: "LinkedIn",
  indeed: "Indeed",
  import: "Imported",
};

/** Human-readable salary range, or null when nothing is set. */
export function formatSalary(
  min: number | null,
  max: number | null,
  currency: string,
  period: SalaryPeriod,
): string | null {
  if (min === null && max === null) return null;

  const format = (value: number) => {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
      }).format(value);
    } catch {
      return `${currency} ${Math.round(value).toLocaleString()}`;
    }
  };

  const range =
    min !== null && max !== null
      ? `${format(min)} – ${format(max)}`
      : format((min ?? max) as number);

  return `${range} ${SALARY_PERIOD_LABELS[period]}`;
}

/** Compact experience label, e.g. "Senior · 5+ yrs". */
export function formatExperience(level: ExperienceLevel, minYears: number | null): string | null {
  const parts: string[] = [];
  if (level !== "unspecified") parts.push(EXPERIENCE_LEVEL_LABELS[level]);
  if (minYears !== null && minYears > 0) parts.push(`${minYears}+ yrs`);
  return parts.length > 0 ? parts.join(" · ") : null;
}
