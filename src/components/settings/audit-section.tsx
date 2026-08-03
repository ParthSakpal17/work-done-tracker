import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { EmptyState, ErrorState, ListSkeleton } from "@/components/data-states";
import { SettingsCard } from "@/components/settings/settings-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDateTime } from "@/lib/format";
import { auditLogQuery } from "@/lib/queries";

const CATEGORIES = ["all", "settings", "security", "account", "privacy"];

export function AuditSection() {
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const audit = useQuery(
    auditLogQuery({ category: category === "all" ? "" : category, page, pageSize: 10 }),
  );

  return (
    <SettingsCard
      id="audit"
      title="Audit log"
      description="Every security and settings change on your account."
    >
      <Select
        value={category}
        onValueChange={(value) => {
          setCategory(value);
          setPage(1);
        }}
      >
        <SelectTrigger className="sm:w-56" aria-label="Filter audit categories">
          <SelectValue placeholder="Category" />
        </SelectTrigger>
        <SelectContent>
          {CATEGORIES.map((value) => (
            <SelectItem key={value} value={value}>
              {value === "all" ? "All activity" : value}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {audit.isPending ? (
        <ListSkeleton rows={4} />
      ) : audit.isError ? (
        <ErrorState error={audit.error} onRetry={() => audit.refetch()} />
      ) : audit.data.items.length === 0 ? (
        <EmptyState title="No activity yet" description="Account changes will be listed here." />
      ) : (
        <>
          <ul className="space-y-2">
            {audit.data.items.map((entry) => (
              <li key={entry.id} className="rounded-lg border border-border/60 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{entry.category}</Badge>
                  <span className="text-sm font-medium">{entry.action}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(entry.createdAt)}
                  </span>
                </div>
                {entry.description ? (
                  <p className="mt-1 text-xs text-muted-foreground">{entry.description}</p>
                ) : null}
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Page {audit.data.page} of {audit.data.pageCount} · {audit.data.total} events
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={audit.data.page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                disabled={audit.data.page >= audit.data.pageCount}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </SettingsCard>
  );
}
