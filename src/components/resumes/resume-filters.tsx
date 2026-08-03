import { Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ResumeListQuery } from "@/lib/schemas";

const SORT_LABELS: Record<ResumeListQuery["sort"], string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  name_asc: "Name A–Z",
  name_desc: "Name Z–A",
  size_desc: "Largest first",
  size_asc: "Smallest first",
};

/** File-type filter, favourites toggle and sort selector. */
export function ResumeFilters({
  query,
  onFileTypeChange,
  onFavoritesChange,
  onSortChange,
  onReset,
  showReset,
}: {
  query: ResumeListQuery;
  onFileTypeChange: (value: ResumeListQuery["fileType"]) => void;
  onFavoritesChange: (value: boolean) => void;
  onSortChange: (value: ResumeListQuery["sort"]) => void;
  onReset: () => void;
  showReset: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={query.fileType}
        onValueChange={(value) => onFileTypeChange(value as ResumeListQuery["fileType"])}
      >
        <SelectTrigger className="w-[140px]" aria-label="Filter by file type">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All formats</SelectItem>
          <SelectItem value="pdf">PDF only</SelectItem>
          <SelectItem value="docx">DOCX only</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={query.sort}
        onValueChange={(value) => onSortChange(value as ResumeListQuery["sort"])}
      >
        <SelectTrigger className="w-[160px]" aria-label="Sort resumes">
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

      <Button
        variant={query.favoritesOnly ? "default" : "outline"}
        aria-pressed={query.favoritesOnly}
        onClick={() => onFavoritesChange(!query.favoritesOnly)}
      >
        <Star
          className={`size-4 ${query.favoritesOnly ? "fill-current" : ""}`}
          aria-hidden="true"
        />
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
