import { getServerConfig } from "@/config/server.config";
import type {
  Paginated,
  ResumeParsedData,
  ResumePreview,
  ResumeRecord,
  SignedUrlResult,
} from "@/lib/dto";
import type { Db } from "@/lib/repositories/base.server";
import { resumeParsedDataRepository } from "@/lib/repositories/resume-parsed-data.repository.server";
import { mapResume, resumeRepository } from "@/lib/repositories/resume.repository.server";
import { storageRepository } from "@/lib/repositories/storage.repository.server";
import type { CreateResumeInput, ReplaceResumeInput, ResumeListQuery } from "@/lib/schemas";

function significantChars(text: string) {
  return text.replace(/\s/g, "").length;
}

function assertOwnedPath(userId: string, storagePath: string) {
  if (!storagePath.startsWith(`${userId}/`)) throw new Error("Invalid upload path");
}

async function parseUpload(db: Db, storagePath: string, fileType: "pdf" | "docx") {
  const bytes = await storageRepository.download(db, storagePath);
  if (!bytes) throw new Error("We couldn't read the uploaded file. Please try uploading again.");

  const { extractResumeText } = await import("@/lib/resumes/extract.server");
  let text = "";
  try {
    text = await extractResumeText(bytes, fileType);
  } catch (error) {
    console.error("[resumes] extraction failed", error);
  }

  if (significantChars(text) < getServerConfig().minResumeChars) {
    await storageRepository.remove(db, storagePath);
    throw new Error(
      "We couldn't read enough text from that file. If it's a scanned image, please upload a text-based PDF or DOCX.",
    );
  }
  return text;
}

export const resumeService = {
  /** Paginated, searchable, filterable and sortable resume list. */
  async list(db: Db, userId: string, query: ResumeListQuery): Promise<Paginated<ResumeRecord>> {
    const { rows, total } = await resumeRepository.listByUser(db, userId, query);
    const parsed = await resumeParsedDataRepository.listByResumes(
      db,
      userId,
      rows.map((row) => String(row["id"])),
    );
    const items = rows.map((row) => mapResume(row, parsed.get(String(row["id"])) ?? null));
    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      pageCount: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  },

  async get(db: Db, userId: string, id: string): Promise<ResumeRecord> {
    const row = await resumeRepository.findById(db, userId, id);
    if (!row) throw new Error("Resume not found");
    const parsed = await resumeParsedDataRepository.findByResume(db, userId, id);
    return mapResume(row, parsed);
  },

  /** Registers a resume the browser uploaded straight to private storage. */
  async register(db: Db, userId: string, input: CreateResumeInput): Promise<ResumeRecord> {
    assertOwnedPath(userId, input.storagePath);
    const text = await parseUpload(db, input.storagePath, input.fileType);

    const row = await resumeRepository.create(db, userId, {
      title: input.fileName.replace(/\.(pdf|docx)$/i, ""),
      fileName: input.fileName,
      storagePath: input.storagePath,
      fileType: input.fileType,
      fileSize: input.fileSize,
    });

    const parsed = await resumeParsedDataRepository.upsert(db, userId, {
      resumeId: String(row["id"]),
      content: text,
      parser: input.fileType,
    });

    return mapResume(row, parsed);
  },

  /** Swaps the underlying file of an existing resume, keeping its identity. */
  async replaceFile(db: Db, userId: string, input: ReplaceResumeInput): Promise<ResumeRecord> {
    assertOwnedPath(userId, input.storagePath);
    const existing = await resumeRepository.findById(db, userId, input.id);
    if (!existing) throw new Error("Resume not found");

    const text = await parseUpload(db, input.storagePath, input.fileType);
    const previousPath = String(existing["storage_path"]);

    const row = await resumeRepository.update(db, userId, input.id, {
      file_name: input.fileName,
      storage_path: input.storagePath,
      file_type: input.fileType,
      file_size: input.fileSize,
    });

    const parsed = await resumeParsedDataRepository.upsert(db, userId, {
      resumeId: input.id,
      content: text,
      parser: input.fileType,
    });

    if (previousPath && previousPath !== input.storagePath) {
      await storageRepository.remove(db, previousPath);
    }

    return mapResume(row, parsed);
  },

  async rename(db: Db, userId: string, id: string, title: string): Promise<ResumeRecord> {
    const row = await resumeRepository.update(db, userId, id, { title });
    const parsed = await resumeParsedDataRepository.findByResume(db, userId, id);
    return mapResume(row, parsed);
  },

  async setFavorite(
    db: Db,
    userId: string,
    id: string,
    isFavorite: boolean,
  ): Promise<ResumeRecord> {
    const row = await resumeRepository.update(db, userId, id, { is_favorite: isFavorite });
    const parsed = await resumeParsedDataRepository.findByResume(db, userId, id);
    return mapResume(row, parsed);
  },

  /** Copies the stored file and its parsed data into a brand new resume. */
  async duplicate(db: Db, userId: string, id: string): Promise<ResumeRecord> {
    const existing = await resumeRepository.findById(db, userId, id);
    if (!existing) throw new Error("Resume not found");

    const sourcePath = String(existing["storage_path"]);
    const fileName = String(existing["file_name"]);
    const targetPath = `${userId}/${crypto.randomUUID()}-${fileName.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80)}`;
    await storageRepository.copy(db, sourcePath, targetPath);

    const row = await resumeRepository.create(db, userId, {
      title: `${String(existing["title"])} (copy)`,
      fileName,
      storagePath: targetPath,
      fileType: String(existing["file_type"]),
      fileSize: Number(existing["file_size"] ?? 0),
    });

    const sourceParsed = await resumeParsedDataRepository.findByResume(db, userId, id);
    const parsed = await resumeParsedDataRepository.upsert(db, userId, {
      resumeId: String(row["id"]),
      content: sourceParsed?.content ?? "",
      parser: sourceParsed?.parser ?? String(existing["file_type"]),
    });

    return mapResume(row, parsed);
  },

  async remove(db: Db, userId: string, id: string): Promise<void> {
    const path = await resumeRepository.findStoragePath(db, userId, id);
    if (!path) throw new Error("Resume not found");
    await storageRepository.remove(db, path);
    await resumeRepository.remove(db, userId, id);
  },

  async parsedData(db: Db, userId: string, id: string): Promise<ResumeParsedData | null> {
    return resumeParsedDataRepository.findByResume(db, userId, id);
  },

  /** Metadata + parsed text + a short-lived signed URL for the original file. */
  async preview(db: Db, userId: string, id: string): Promise<ResumePreview> {
    const row = await resumeRepository.findById(db, userId, id);
    if (!row) throw new Error("Resume not found");
    const parsed = await resumeParsedDataRepository.findByResume(db, userId, id);
    const fileUrl = await storageRepository.signedUrl(db, String(row["storage_path"]), 300);
    return { resume: mapResume(row, parsed), parsed, fileUrl };
  },

  async createDownloadUrl(db: Db, userId: string, id: string): Promise<SignedUrlResult> {
    const path = await resumeRepository.findStoragePath(db, userId, id);
    if (!path) throw new Error("Resume not found");
    const url = await storageRepository.signedUrl(db, path);
    if (!url) throw new Error("Could not create a download link");
    return { url };
  },

  /** Text used by the analysis pipeline. */
  async textFor(db: Db, userId: string, id: string) {
    const row = await resumeRepository.findById(db, userId, id);
    if (!row) return null;
    const parsed = await resumeParsedDataRepository.findByResume(db, userId, id);
    return {
      id: String(row["id"]),
      fileName: String(row["title"] ?? row["file_name"]),
      text: parsed?.content ?? "",
    };
  },
};
