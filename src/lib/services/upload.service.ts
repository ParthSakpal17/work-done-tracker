import { appConfig } from "@/config/app.config";
import { supabase } from "@/integrations/supabase/client";
import {
  ALLOWED_RESUME_TYPES,
  MAX_RESUME_BYTES,
  type CreateResumeInput,
  type ResumeFileType,
} from "@/lib/schemas";

export const ACCEPTED_RESUME_EXTENSIONS = ".pdf,.docx";

/** Client-side upload service: validates then streams the file to private storage. */
export const uploadService = {
  maxBytes(): number {
    return MAX_RESUME_BYTES;
  },

  resolveType(file: File): ResumeFileType {
    const byMime = (ALLOWED_RESUME_TYPES as Record<string, ResumeFileType>)[file.type];
    if (byMime) return byMime;
    const lower = file.name.toLowerCase();
    if (lower.endsWith(".pdf")) return "pdf";
    if (lower.endsWith(".docx")) return "docx";
    throw new Error("Only PDF and DOCX resumes are supported.");
  },

  validate(file: File): ResumeFileType {
    if (file.size > MAX_RESUME_BYTES) {
      throw new Error(`File must be ${Math.round(MAX_RESUME_BYTES / (1024 * 1024))}MB or smaller.`);
    }
    if (file.size === 0) throw new Error("That file is empty.");
    return this.resolveType(file);
  },

  async upload(file: File, userId: string): Promise<CreateResumeInput> {
    const fileType = this.validate(file);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80);
    const storagePath = `${userId}/${crypto.randomUUID()}-${safeName}`;

    const { error } = await supabase.storage
      .from(appConfig.resumeBucket)
      .upload(storagePath, file, { ...(file.type ? { contentType: file.type } : {}), upsert: false });

    if (error) throw new Error(error.message);

    return {
      storagePath,
      fileName: file.name.slice(0, 200),
      fileType,
      fileSize: file.size,
    };
  },
};
