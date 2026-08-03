import { FileUp, Loader2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ACCEPTED_RESUME_EXTENSIONS, uploadService } from "@/lib/services/upload.service";
import { errorMessage } from "@/lib/format";

/**
 * Drag-and-drop + click-to-browse uploader. Validation is delegated to the
 * upload service so the same rules apply everywhere.
 */
export function ResumeUpload({
  onFile,
  isUploading,
  className,
  compact,
}: {
  onFile: (file: File) => void;
  isUploading?: boolean;
  className?: string;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accept = (file: File | undefined) => {
    if (!file) return;
    try {
      uploadService.validate(file);
      setError(null);
      onFile(file);
    } catch (validationError) {
      setError(errorMessage(validationError, "That file can't be uploaded."));
    }
  };

  return (
    <div className={className}>
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload a resume"
        aria-busy={isUploading}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          accept(event.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-card/50 text-center transition-colors",
          compact ? "px-4 py-6" : "px-6 py-12",
          dragging && "border-primary bg-primary/5",
          isUploading && "pointer-events-none opacity-70",
        )}
      >
        <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          {isUploading ? (
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          ) : dragging ? (
            <FileUp className="size-5" aria-hidden="true" />
          ) : (
            <UploadCloud className="size-5" aria-hidden="true" />
          )}
        </div>
        <p className="font-medium text-foreground">
          {isUploading ? "Uploading and parsing…" : "Drop your resume here"}
        </p>
        <p className="text-sm text-muted-foreground">
          PDF or DOCX, up to {Math.round(uploadService.maxBytes() / (1024 * 1024))}MB — or{" "}
          <span className="text-primary underline">browse files</span>
        </p>
        {error ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_RESUME_EXTENSIONS}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          accept(file);
        }}
      />

      {compact ? null : (
        <div className="mt-3 flex justify-center">
          <Button variant="outline" disabled={isUploading} onClick={() => inputRef.current?.click()}>
            Choose a file
          </Button>
        </div>
      )}
    </div>
  );
}
