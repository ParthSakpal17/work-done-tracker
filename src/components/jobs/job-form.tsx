import { Loader2, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { RichTextEditor } from "@/components/editor/rich-text-editor";
import { TagInput } from "@/components/jobs/tag-input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { JobRecord } from "@/lib/dto";
import { extractKeywords } from "@/lib/jobs/keywords";
import {
  EMPLOYMENT_TYPE_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  SALARY_PERIOD_LABELS,
} from "@/lib/jobs/labels";
import { htmlToPlainText, richTextWordCount } from "@/lib/jobs/rich-text";
import {
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  SALARY_PERIODS,
  jobDescriptionSchema,
  type EmploymentType,
  type ExperienceLevel,
  type JobDescriptionInput,
  type JobInsights,
  type SalaryPeriod,
} from "@/lib/schemas";

type FormState = JobDescriptionInput & { changeNote: string };

const EMPTY: FormState = {
  title: "",
  company: "",
  description: "",
  location: "",
  employmentType: "unspecified",
  experienceLevel: "unspecified",
  minExperienceYears: null,
  education: "",
  salaryMin: null,
  salaryMax: null,
  salaryCurrency: "USD",
  salaryPeriod: "year",
  requiredSkills: [],
  preferredSkills: [],
  responsibilities: [],
  source: "manual",
  sourceUrl: null,
  externalId: null,
  changeNote: "",
};

function toFormState(job: JobRecord): FormState {
  return {
    title: job.title,
    company: job.company,
    description: job.description,
    location: job.location,
    employmentType: job.employmentType,
    experienceLevel: job.experienceLevel,
    minExperienceYears: job.minExperienceYears,
    education: job.education,
    salaryMin: job.salaryMin,
    salaryMax: job.salaryMax,
    salaryCurrency: job.salaryCurrency,
    salaryPeriod: job.salaryPeriod,
    requiredSkills: job.requiredSkills,
    preferredSkills: job.preferredSkills,
    responsibilities: job.responsibilities,
    source: job.source,
    sourceUrl: job.sourceUrl,
    externalId: job.externalId,
    changeNote: "",
  };
}

function numberOrNull(value: string): number | null {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Create/edit form for a job description. Pure presentation: the parent owns
 * persistence and AI calls through the job hooks.
 */
export function JobForm({
  open,
  job,
  isPending,
  isAnalyzing,
  insights,
  onOpenChange,
  onSubmit,
  onAnalyze,
}: {
  open: boolean;
  job: JobRecord | null;
  isPending: boolean;
  isAnalyzing: boolean;
  insights: JobInsights | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: JobDescriptionInput & { changeNote: string }) => void;
  onAnalyze: (input: { title: string; description: string }) => void;
}) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset whenever the dialog opens for a different record.
  useEffect(() => {
    if (!open) return;
    setForm(job ? toFormState(job) : EMPTY);
    setErrors({});
  }, [open, job]);

  // Fold AI results into the draft without clobbering the user's own text.
  useEffect(() => {
    if (!insights) return;
    setForm((current) => ({
      ...current,
      education: current.education || insights.education,
      minExperienceYears: current.minExperienceYears ?? insights.min_experience_years,
      requiredSkills:
        current.requiredSkills.length > 0 ? current.requiredSkills : insights.required_skills,
      preferredSkills:
        current.preferredSkills.length > 0 ? current.preferredSkills : insights.preferred_skills,
      responsibilities:
        current.responsibilities.length > 0 ? current.responsibilities : insights.responsibilities,
    }));
  }, [insights]);

  const set = <Key extends keyof FormState>(key: Key, value: FormState[Key]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const plainText = useMemo(() => htmlToPlainText(form.description), [form.description]);
  const localKeywords = useMemo(
    () => (plainText.length > 40 ? extractKeywords(plainText, 12) : []),
    [plainText],
  );

  const submit = () => {
    const { changeNote, ...rest } = form;
    const parsed = jobDescriptionSchema.safeParse(rest);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    onSubmit({ ...parsed.data, changeNote });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{job ? "Edit job description" : "New job description"}</DialogTitle>
          <DialogDescription>
            Paste the posting, then let AI extract keywords, skills and responsibilities used for
            resume scoring.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[62vh] pr-3">
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="job-title">Job title</Label>
                <Input
                  id="job-title"
                  value={form.title}
                  onChange={(event) => set("title", event.target.value)}
                  placeholder="Senior Frontend Engineer"
                  aria-invalid={Boolean(errors["title"])}
                />
                {errors["title"] ? (
                  <p className="text-xs text-destructive">{errors["title"]}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="job-company">Company</Label>
                <Input
                  id="job-company"
                  value={form.company ?? ""}
                  onChange={(event) => set("company", event.target.value)}
                  placeholder="Acme Inc."
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="job-location">Location</Label>
                <Input
                  id="job-location"
                  value={form.location}
                  onChange={(event) => set("location", event.target.value)}
                  placeholder="Remote · Berlin"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="job-employment">Employment type</Label>
                <Select
                  value={form.employmentType}
                  onValueChange={(value) => set("employmentType", value as EmploymentType)}
                >
                  <SelectTrigger id="job-employment">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EMPLOYMENT_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {EMPLOYMENT_TYPE_LABELS[type]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="job-experience">Experience level</Label>
                <Select
                  value={form.experienceLevel}
                  onValueChange={(value) => set("experienceLevel", value as ExperienceLevel)}
                >
                  <SelectTrigger id="job-experience">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPERIENCE_LEVELS.map((level) => (
                      <SelectItem key={level} value={level}>
                        {EXPERIENCE_LEVEL_LABELS[level]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="job-description">Description</Label>
                <span className="text-xs text-muted-foreground">
                  {richTextWordCount(form.description).toLocaleString()} words
                </span>
              </div>
              <RichTextEditor
                value={form.description}
                onChange={(html) => set("description", html)}
                ariaLabel="Job description"
                invalid={Boolean(errors["description"])}
              />
              {errors["description"] ? (
                <p className="text-xs text-destructive">{errors["description"]}</p>
              ) : null}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isAnalyzing || form.title.trim().length < 2 || plainText.length < 50}
                  onClick={() => onAnalyze({ title: form.title.trim(), description: plainText })}
                >
                  {isAnalyzing ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="size-4" aria-hidden="true" />
                  )}
                  {isAnalyzing ? "Analysing…" : "Extract with AI"}
                </Button>
                {localKeywords.length > 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Detected keywords: {localKeywords.slice(0, 6).join(", ")}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <TagInput
                id="job-required-skills"
                label="Required skills"
                values={form.requiredSkills}
                onChange={(values) => set("requiredSkills", values)}
              />
              <TagInput
                id="job-preferred-skills"
                label="Preferred skills"
                values={form.preferredSkills}
                onChange={(values) => set("preferredSkills", values)}
              />
            </div>

            <TagInput
              id="job-responsibilities"
              label="Responsibilities"
              values={form.responsibilities}
              onChange={(values) => set("responsibilities", values)}
              placeholder="Add a responsibility and press Enter"
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="job-education">Education</Label>
                <Textarea
                  id="job-education"
                  rows={2}
                  value={form.education}
                  onChange={(event) => set("education", event.target.value)}
                  placeholder="BSc in Computer Science or equivalent experience"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="job-min-years">Minimum years of experience</Label>
                <Input
                  id="job-min-years"
                  type="number"
                  min={0}
                  max={60}
                  value={form.minExperienceYears ?? ""}
                  onChange={(event) => set("minExperienceYears", numberOrNull(event.target.value))}
                  placeholder="5"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-2">
                <Label htmlFor="job-salary-min">Salary min</Label>
                <Input
                  id="job-salary-min"
                  type="number"
                  min={0}
                  value={form.salaryMin ?? ""}
                  onChange={(event) => set("salaryMin", numberOrNull(event.target.value))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="job-salary-max">Salary max</Label>
                <Input
                  id="job-salary-max"
                  type="number"
                  min={0}
                  value={form.salaryMax ?? ""}
                  onChange={(event) => set("salaryMax", numberOrNull(event.target.value))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="job-currency">Currency</Label>
                <Input
                  id="job-currency"
                  value={form.salaryCurrency}
                  maxLength={8}
                  onChange={(event) => set("salaryCurrency", event.target.value.toUpperCase())}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="job-period">Period</Label>
                <Select
                  value={form.salaryPeriod}
                  onValueChange={(value) => set("salaryPeriod", value as SalaryPeriod)}
                >
                  <SelectTrigger id="job-period">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SALARY_PERIODS.map((period) => (
                      <SelectItem key={period} value={period}>
                        {SALARY_PERIOD_LABELS[period]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="job-source-url">Source URL (LinkedIn, Indeed, careers page)</Label>
                <Input
                  id="job-source-url"
                  value={form.sourceUrl ?? ""}
                  onChange={(event) =>
                    set("sourceUrl", event.target.value.trim() === "" ? null : event.target.value)
                  }
                  placeholder="https://www.linkedin.com/jobs/view/…"
                  aria-invalid={Boolean(errors["sourceUrl"])}
                />
                {errors["sourceUrl"] ? (
                  <p className="text-xs text-destructive">{errors["sourceUrl"]}</p>
                ) : null}
              </div>
              {job ? (
                <div className="space-y-2">
                  <Label htmlFor="job-change-note">Change note (saved with this version)</Label>
                  <Input
                    id="job-change-note"
                    value={form.changeNote}
                    maxLength={200}
                    onChange={(event) => set("changeNote", event.target.value)}
                    placeholder="Updated required skills"
                  />
                </div>
              ) : null}
            </div>
          </div>
        </ScrollArea>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={isPending}>
            {isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {job ? "Save changes" : "Create job"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
