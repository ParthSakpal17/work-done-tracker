import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

import { EmptyState, ErrorState, ListSkeleton, SuccessState } from "@/components/data-states";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useResumeUpload } from "@/hooks/use-resume-upload";
import { errorMessage, formatBytes, formatDateTime } from "@/lib/format";
import { resumesQuery } from "@/lib/queries";
import { createResumeDownloadUrl, deleteResume } from "@/lib/resumes.functions";
import { ACCEPTED_RESUME_EXTENSIONS } from "@/lib/services/upload.service";

const TITLE = "Resumes — ResumeRank AI";
const DESCRIPTION = "Your uploaded resumes. Files stay private to your account.";

export const Route = createFileRoute("/_authenticated/resumes")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResumesPage,
  pendingComponent: () => (
    <PageShell title="Resumes" description={DESCRIPTION}>
      <ListSkeleton rows={3} />
    </PageShell>
  ),
  errorComponent: ({ error }) => (
    <PageShell title="Resumes" description={DESCRIPTION}>
      <ErrorState error={error} />
    </PageShell>
  ),
});

function ResumesPage() {
  const queryClient = useQueryClient();
  const resumes = useQuery(resumesQuery);
  const fileInput = useRef<HTMLInputElement>(null);
  const upload = useResumeUpload();

  const remove = useMutation({
    mutationFn: (id: string) => deleteResume({ data: { id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["resumes"] });
      toast.success("Resume deleted");
    },
    onError: (error) => toast.error("Couldn't delete", { description: errorMessage(error) }),
  });

  const download = useMutation({
    mutationFn: (id: string) => createResumeDownloadUrl({ data: { id } }),
    onSuccess: ({ url }) => window.open(url, "_blank", "noopener,noreferrer"),
    onError: (error) => toast.error("Couldn't create a link", { description: errorMessage(error) }),
  });

  const uploadButton = (
    <>
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPTED_RESUME_EXTENSIONS}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) upload.mutate(file);
        }}
      />
      <Button disabled={upload.isPending} onClick={() => fileInput.current?.click()}>
        {upload.isPending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Upload className="size-4" aria-hidden="true" />
        )}
        {upload.isPending ? "Uploading…" : "Upload resume"}
      </Button>
    </>
  );

  return (
    <PageShell title="Resumes" description={DESCRIPTION} actions={uploadButton}>
      {upload.isSuccess ? (
        <SuccessState
          title="Upload complete"
          description={`${upload.data.fileName} is ready to analyse.`}
        />
      ) : null}
      {upload.isError ? <ErrorState title="Upload failed" error={upload.error} className="mb-4" /> : null}

      <div className="mt-4">
        {resumes.isPending ? (
          <ListSkeleton rows={3} />
        ) : resumes.isError ? (
          <ErrorState error={resumes.error} onRetry={() => resumes.refetch()} />
        ) : resumes.data.length === 0 ? (
          <EmptyState
            icon={<FileText className="size-5" aria-hidden="true" />}
            title="No resumes yet"
            description="Upload a text-based PDF or DOCX to start scoring it against job descriptions."
          />
        ) : (
          <div className="space-y-3">
            {resumes.data.map((resume) => (
              <Card key={resume.id}>
                <CardContent className="flex flex-wrap items-center gap-4 py-4">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="size-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">{resume.fileName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {resume.fileType.toUpperCase()} · {formatBytes(resume.fileSize)} ·{" "}
                      {formatDateTime(resume.createdAt)}
                    </p>
                  </div>
                  <Badge variant="outline">{resume.charCount.toLocaleString()} chars</Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Download ${resume.fileName}`}
                    disabled={download.isPending}
                    onClick={() => download.mutate(resume.id)}
                  >
                    <Download className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${resume.fileName}`}
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(resume.id)}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}
