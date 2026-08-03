import { ExternalLink } from "lucide-react";

import { ErrorState, LoadingState } from "@/components/data-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ResumePreview as ResumePreviewData } from "@/lib/dto";
import { formatBytes, formatDateTime } from "@/lib/format";

/** Resume preview dialog: parsed text, metadata and the original file. */
export function ResumePreview({
  open,
  onOpenChange,
  isPending,
  error,
  data,
  onRetry,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  error?: unknown;
  data?: ResumePreviewData;
  onRetry?: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="truncate">{data?.resume.title ?? "Resume preview"}</DialogTitle>
          <DialogDescription>
            {data
              ? `${data.resume.fileName} · ${data.resume.fileType.toUpperCase()} · ${formatBytes(
                  data.resume.fileSize,
                )}`
              : "Loading the parsed text and file details."}
          </DialogDescription>
        </DialogHeader>

        {isPending ? (
          <LoadingState label="Loading preview…" />
        ) : error ? (
          <ErrorState error={error} {...(onRetry ? { onRetry } : {})} />
        ) : data ? (
          <Tabs defaultValue="text">
            <TabsList>
              <TabsTrigger value="text">Parsed text</TabsTrigger>
              <TabsTrigger value="metadata">Metadata</TabsTrigger>
            </TabsList>

            <TabsContent value="text">
              {data.parsed && data.parsed.content ? (
                <ScrollArea className="h-[45vh] rounded-lg border border-border bg-muted/30 p-4">
                  <pre className="whitespace-pre-wrap font-sans text-sm text-foreground">
                    {data.parsed.content}
                  </pre>
                </ScrollArea>
              ) : (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No parsed text is stored for this resume yet.
                </p>
              )}
            </TabsContent>

            <TabsContent value="metadata">
              <dl className="grid gap-3 sm:grid-cols-2">
                <Meta label="Display name" value={data.resume.title} />
                <Meta label="Original file" value={data.resume.fileName} />
                <Meta label="Format" value={data.resume.fileType.toUpperCase()} />
                <Meta label="Size" value={formatBytes(data.resume.fileSize)} />
                <Meta label="Characters parsed" value={data.resume.charCount.toLocaleString()} />
                <Meta label="Words parsed" value={data.resume.wordCount.toLocaleString()} />
                <Meta label="Uploaded" value={formatDateTime(data.resume.createdAt)} />
                <Meta label="Last updated" value={formatDateTime(data.resume.updatedAt)} />
                <Meta label="Parser" value={data.parsed?.parser?.toUpperCase() || "—"} />
                <div className="space-y-1">
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                    Favourite
                  </dt>
                  <dd>
                    <Badge variant={data.resume.isFavorite ? "default" : "outline"}>
                      {data.resume.isFavorite ? "Yes" : "No"}
                    </Badge>
                  </dd>
                </div>
              </dl>
            </TabsContent>

            {data.fileUrl ? (
              <div className="mt-4">
                <Button asChild variant="outline">
                  <a href={data.fileUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="size-4" aria-hidden="true" />
                    Open original file
                  </a>
                </Button>
              </div>
            ) : null}
          </Tabs>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="truncate text-sm font-medium text-foreground">{value}</dd>
    </div>
  );
}
