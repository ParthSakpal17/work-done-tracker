/**
 * Resume text extraction. Runs in the Cloudflare Worker runtime, so both
 * parsers are pure JS with no native bindings or filesystem access.
 */
export async function extractResumeText(
  bytes: Uint8Array,
  fileType: "pdf" | "docx",
): Promise<string> {
  if (fileType === "pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(bytes);
    const { text } = await extractText(pdf, { mergePages: true });
    return cleanup(Array.isArray(text) ? text.join("\n") : text);
  }

  const mammoth = await import("mammoth");
  const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const { value } = await mammoth.extractRawText({ buffer });
  return cleanup(value);
}

function cleanup(raw: string) {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 60000);
}
