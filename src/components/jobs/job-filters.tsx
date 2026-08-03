import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Star } from "lucide-react";
import { EMPLOYMENT_TYPE_LABELS, EXPERIENCE_LEVEL_LABELS } from "@/lib/jobs/labels";
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, type JobListQuery } from "@/lib/schemas";

const SORT_LABELS: Record<JobListQuery["sort"], string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  title_asc: "Title A–Z",
  title_desc: "Title Z–A",
};

const STATUS_LABELS: Record<JobListQuery["status"], string> = {
  active: "Active",
  archived: "Archived",
  all: "All jobs",
};

/** Debounced search field for job titles, companies and locations. */
export function JobSearch({
  value,
  onChange,
  debounceMs = 300,
}: {
  value: string;
  onChange: (value: string) => void;
  debounceMs?: number;
}) {
  const [draft, setDraft] = useState(value);

  useEffect(() => setDraft(value), [value]);

  useEffect(() => {
    if (draft === value) return;
    const timer = setTimeout(() => onChange(draft), debounceMs);
    return () => clearTimeout(timer);
  }, [draft, value, onChange, debounceMs]);

  return (
    <div className="relative w-full sm:max-w-xs">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Search title, company, location…"
        aria-label="Search job descriptions"
        className="pl-9 pr-9"
      />
      {draft ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Clear search"
          className="absolute right-1 top-1/2 size-7 -translate-y-1/2"
          onClick={() => {
            setDraft("");
            onChange("");
          }}
        >
          <X className="size-4" aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  );
}

/** Employment type, seniority, status, favourites and sort controls. */
export function JobFilters({
  query,
  onEmploymentTypeChange,
  onExperienceLevelChange,
  onStatusChange,
  onFavoritesChange,
  onSortChange,
  onReset,
  showReset,
}: {
  query: JobListQuery;
  onEmploymentTypeChange: (value: JobListQuery["employmentType"]) => void;
  onExperienceLevelChange: (value: JobListQuery["experienceLevel"]) => void;
  onStatusChange: (value: JobListQuery["status"]) => void;
  onFavoritesChange: (value: boolean) => void;
  onSortChange: (value: JobListQuery["sort"]) => void;
  onReset: () => void;
  showReset: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={query.employmentType}
        onValueChange={(value) => onEmploymentTypeChange(value as JobListQuery["employmentType"])}
      >
        <SelectTrigger className="w-[150px]" aria-label="Filter by employment type">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All types</SelectItem>
          {EMPLOYMENT_TYPES.map((type) => (
            <SelectItem key={type} value={type}>
              {EMPLOYMENT_TYPE_LABELS[type]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={query.experienceLevel}
        onValueChange={(value) => onExperienceLevelChange(value as JobListQuery["experienceLevel"])}
      >
        <SelectTrigger className="w-[150px]" aria-label="Filter by experience level">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All levels</SelectItem>
          {EXPERIENCE_LEVELS.map((level) => (
            <SelectItem key={level} value={level}>
              {EXPERIENCE_LEVEL_LABELS[level]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={query.status}
        onValueChange={(value) => onStatusChange(value as JobListQuery["status"])}
      >
        <SelectTrigger className="w-[130px]" aria-label="Filter by archive status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(STATUS_LABELS) as JobListQuery["status"][]).map((status) => (
            <SelectItem key={status} value={status}>
              {STATUS_LABELS[status]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={query.sort}
        onValueChange={(value) => onSortChange(value as JobListQuery["sort"])}
      >
        <SelectTrigger className="w-[150px]" aria-label="Sort job descriptions">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(SORT_LABELS) as JobListQuery["sort"][]).map((sort) => (
            <SelectItem key={sort} value={sort}>
              {SORT_LABELS[sort]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        variant={query.favoritesOnly ? "default" : "outline"}
        aria-pressed={query.favoritesOnly}
        onClick={() => onFavoritesChange(!query.favoritesOnly)}
      >
        <Star className={`size-4 ${query.favoritesOnly ? "fill-current" : ""}`} aria-hidden="true" />
        Favourites
      </Button>

      {showReset ? (
        <Button variant="ghost" onClick={onReset}>
          Clear filters
        </Button>
      ) : null}
    </div>
  );
}
