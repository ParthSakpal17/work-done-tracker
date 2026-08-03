import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAuth } from "@/hooks/use-auth";
import type { ResumeRecord } from "@/lib/dto";
import { errorMessage } from "@/lib/format";
import { registerResume } from "@/lib/resumes.functions";
import { uploadService } from "@/lib/services/upload.service";

/** Upload + register a resume, invalidating the resume list on success. */
export function useResumeUpload(onUploaded?: (resume: ResumeRecord) => void) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (file: File): Promise<ResumeRecord> => {
      if (!user) throw new Error("Your session expired. Please sign in again.");
      const uploaded = await uploadService.upload(file, user.id);
      return registerResume({ data: uploaded });
    },
    onSuccess: async (resume) => {
      await queryClient.invalidateQueries({ queryKey: ["resumes"] });
      toast.success(`${resume.fileName} uploaded`, {
        description: `${resume.charCount.toLocaleString()} characters of text extracted.`,
      });
      onUploaded?.(resume);
    },
    onError: (error) => toast.error("Upload failed", { description: errorMessage(error) }),
  });
}
