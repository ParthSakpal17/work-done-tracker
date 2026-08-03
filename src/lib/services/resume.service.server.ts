import { getServerConfig } from "@/config/server.config";
import type { ResumeRecord, SignedUrlResult } from "@/lib/dto";
import type { Db } from "@/lib/repositories/base.server";
import { resumeRepository } from "@/lib/repositories/resume.repository.server";
import { storageRepository } from "@/lib/repositories/storage.repository.server";
import type { CreateResumeInput } from "@/lib/schemas";

function countChars(text: string) {
  return text.replace(/\s/g, "").length;
}

export const resumeService = {
  list(db: Db, userId: string): Promise<ResumeRecord[]> {
    return resumeRepository.listByUser(db, userId);
  },

  /**
   * Registers a resume the browser uploaded directly to private storage:
   * validates ownership of the path, extracts text, then persists the row.
   */
  async register(db: Db, userId: string, input: CreateResumeInput): Promise<ResumeRecord> {
    if (!input.storagePath.startsWith(`${userId}/`)) {
      throw new Error("Invalid upload path");
    }

    const bytes = await storageRepository.download(db, input.storagePath);
    if (!bytes) {
      throw new Error("We couldn't read the uploaded file. Please try uploading again.");
    }

    const { extractResumeText } = await import("@/lib/resumes/extract.server");

    let extractedText = "";
    try {
      extractedText = await extractResumeText(bytes, input.fileType);
    } catch (error) {
      console.error("[resumes] extraction failed", error);
    }

    if (countChars(extractedText) < getServerConfig().minResumeChars) {
      await storageRepository.remove(db, input.storagePath);
      throw new Error(
        "We couldn't read enough text from that file. If it's a scanned image, please upload a text-based PDF or DOCX.",
      );
    }

    return resumeRepository.create(db, userId, {
      fileName: input.fileName,
      storagePath: input.storagePath,
      fileType: input.fileType,
      fileSize: input.fileSize,
      extractedText,
    });
  },

  async remove(db: Db, userId: string, id: string): Promise<void> {
    const path = await resumeRepository.findStoragePath(db, userId, id);
    if (!path) throw new Error("Resume not found");
    await storageRepository.remove(db, path);
    await resumeRepository.remove(db, userId, id);
  },

  async createDownloadUrl(db: Db, userId: string, id: string): Promise<SignedUrlResult> {
    const path = await resumeRepository.findStoragePath(db, userId, id);
    if (!path) throw new Error("Resume not found");
    const url = await storageRepository.signedUrl(db, path);
    if (!url) throw new Error("Could not create a download link");
    return { url };
  },
};
