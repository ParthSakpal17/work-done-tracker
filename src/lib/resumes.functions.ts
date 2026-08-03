import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createResumeSchema, uuidSchema } from "@/lib/schemas";

export const listResumes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("resumes")
      .select("id, file_name, file_type, file_size, created_at, extracted_text")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => ({
      id: row.id as string,
      fileName: row.file_name as string,
      fileType: row.file_type as string,
      fileSize: row.file_size as number,
      createdAt: row.created_at as string,
      hasText: Boolean(row.extracted_text && String(row.extracted_text).length > 0),
      charCount: row.extracted_text ? String(row.extracted_text).length : 0,
    }));
  });

/**
 * Called after the browser uploads straight to private storage. Downloads the
 * file server-side, extracts text, and records the resume row.
 */
export const registerResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => createResumeSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { extractResumeText } = await import("@/lib/resumes/extract.server");

    // The storage path must live inside the caller's own folder.
    if (!data.storagePath.startsWith(`${context.userId}/`)) {
      throw new Error("Invalid upload path");
    }

    const download = await context.supabase.storage.from("resumes").download(data.storagePath);
    if (download.error || !download.data) {
      throw new Error("We couldn't read the uploaded file. Please try uploading again.");
    }

    const bytes = new Uint8Array(await download.data.arrayBuffer());

    let extractedText = "";
    try {
      extractedText = await extractResumeText(bytes, data.fileType);
    } catch (error) {
      console.error("[resumes] extraction failed", error);
    }

    if (extractedText.replace(/\s/g, "").length < 200) {
      await context.supabase.storage.from("resumes").remove([data.storagePath]);
      throw new Error(
        "We couldn't read enough text from that file. If it's a scanned image, please upload a text-based PDF or DOCX.",
      );
    }

    const { data: inserted, error } = await context.supabase
      .from("resumes")
      .insert({
        user_id: context.userId,
        file_name: data.fileName,
        storage_path: data.storagePath,
        file_type: data.fileType,
        file_size: data.fileSize,
        extracted_text: extractedText,
      })
      .select("id, file_name, file_type, file_size, created_at")
      .single();

    if (error || !inserted) throw new Error(error?.message ?? "Could not save resume");

    return {
      id: inserted.id as string,
      fileName: inserted.file_name as string,
      fileType: inserted.file_type as string,
      fileSize: inserted.file_size as number,
      createdAt: inserted.created_at as string,
      charCount: extractedText.length,
    };
  });

export const deleteResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: uuidSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: resume } = await context.supabase
      .from("resumes")
      .select("storage_path")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (!resume) throw new Error("Resume not found");

    await context.supabase.storage.from("resumes").remove([resume.storage_path as string]);

    const { error } = await context.supabase
      .from("resumes")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);

    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const createResumeDownloadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: uuidSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: resume } = await context.supabase
      .from("resumes")
      .select("storage_path")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (!resume) throw new Error("Resume not found");

    const { data: signed, error } = await context.supabase.storage
      .from("resumes")
      .createSignedUrl(resume.storage_path as string, 60);

    if (error || !signed) throw new Error("Could not create a download link");
    return { url: signed.signedUrl };
  });
