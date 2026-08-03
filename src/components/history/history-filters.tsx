import { RotateCcw, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { JobRecord, ResumeRecord } from "@/lib/dto";
import type { AnalysisListQuery } from "@/lib/schemas";

const SORT_LABELS: Record<AnalysisListQuery["sort"], string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  score_desc: "Highest score",
  score_asc: "Lowest score",
};

const ANY = "any";

/** Resume, job, date-range, favourites and sort filters for the history list. */
export function HistoryFilters({
  query,
  resumes,
  jobs,
  onChange,
  onReset,
  showReset,
}: {
  query: AnalysisListQuery;
  resumes: ResumeRecord[];
  jobs: JobRecord[];
  onChange: (patch: Partial<AnalysisListQuery>) => void;
  onReset: () => void;
  showReset: boolean;
}) {
  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Resume</Label>
        <Select
          value={query.resumeId || ANY}
          onValueChange={(value) => onChange({ resumeId: value === ANY ? "" : value })}
        >
          <SelectTrigger className="w-[170px]" aria-label="Filter by resume">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>All resumes</SelectItem>
            {resumes.map((resume) => (
              <SelectItem key={resume.id} value={resume.id}>
                {resume.title || resume.fileName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Job description</Label>
        <Select
          value={query.jobDescriptionId || ANY}
          onValueChange={(value) => onChange({ jobDescriptionId: value === ANY ? "" : value })}
        >
          <SelectTrigger className="w-[190px]" aria-label="Filter by job description">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>All job descriptions</SelectItem>
            {jobs.map((job) => (
              <SelectItem key={job.id} value={job.id}>
                {job.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="history-from" className="text-xs text-muted-foreground">
          From
        </Label>
        <Input
          id="history-from"
          type="date"
          value={query.from}
          max={query.to || undefined}
          onChange={(event) => onChange({ from: event.target.value })}
          className="w-[150px]"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="history-to" className="text-xs text-muted-foreground">
          To
        </Label>
        <Input
          id="history-to"
          type="date"
          value={query.to}
          min={query.from || undefined}
          onChange={(event) => onChange({ to: event.target.value })}
          className="w-[150px]"
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Sort</Label>
        <Select
          value={query.sort}
          onValueChange={(value) => onChange({ sort: value as AnalysisListQuery["sort"] })}
        >
          <SelectTrigger className="w-[160px]" aria-label="Sort analyses">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(SORT_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button
        variant={query.favoritesOnly ? "default" : "outline"}
        aria-pressed={query.favoritesOnly}
        onClick={() => onChange({ favoritesOnly: !query.favoritesOnly })}
      >
        <Star
          className={`size-4 ${query.favoritesOnly ? "fill-current" : ""}`}
          aria-hidden="true"
        />
        Favourites
      </Button>

      {showReset ? (
        <Button variant="ghost" onClick={onReset}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Reset
        </Button>
      ) : null}
    </div>
  );
}
