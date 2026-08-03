import { Plus, X } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Read-only keyword/skill chips. */
export function TagChips({
  values,
  emptyLabel = "None yet",
  variant = "secondary",
  limit,
}: {
  values: string[];
  emptyLabel?: string;
  variant?: "default" | "secondary" | "outline";
  limit?: number;
}) {
  if (values.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
  }
  const shown = limit ? values.slice(0, limit) : values;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {shown.map((value) => (
        <li key={value}>
          <Badge variant={variant}>{value}</Badge>
        </li>
      ))}
      {limit && values.length > limit ? (
        <li>
          <Badge variant="outline">+{values.length - limit} more</Badge>
        </li>
      ) : null}
    </ul>
  );
}

/** Editable tag list used for skills, responsibilities and keywords. */
export function TagInput({
  id,
  label,
  values,
  onChange,
  placeholder = "Add an item and press Enter",
  max = 40,
}: {
  id: string;
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  max?: number;
}) {
  const [draft, setDraft] = useState("");

  const add = () => {
    const value = draft.trim();
    if (!value) return;
    const exists = values.some((item) => item.toLowerCase() === value.toLowerCase());
    if (!exists && values.length < max) onChange([...values, value]);
    setDraft("");
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          placeholder={placeholder}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              add();
            }
          }}
        />
        <Button type="button" variant="outline" onClick={add} aria-label={`Add to ${label}`}>
          <Plus className="size-4" aria-hidden="true" />
        </Button>
      </div>

      {values.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {values.map((value) => (
            <li key={value}>
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary py-0.5 pl-2.5 pr-1 text-xs text-secondary-foreground">
                {value}
                <button
                  type="button"
                  aria-label={`Remove ${value}`}
                  className="rounded-full p-0.5 hover:bg-background/60"
                  onClick={() => onChange(values.filter((item) => item !== value))}
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">Nothing added yet.</p>
      )}
    </div>
  );
}
