/**
 * Rich-text helpers shared by the editor, the keyword extractor and the AI
 * layer. Kept dependency-free so both client and server can use them.
 */

const BLOCK_END = /<\/(p|div|li|h[1-6]|tr|blockquote)>/gi;
const BREAK = /<br\s*\/?>/gi;
const TAG = /<[^>]*>/g;

const ENTITIES: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&rsquo;": "’",
  "&mdash;": "—",
};

/** Strips markup and entities so AI prompts and keyword scans see clean text. */
export function htmlToPlainText(html: string): string {
  const withBreaks = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(BREAK, "\n")
    .replace(BLOCK_END, "\n");

  const text = withBreaks.replace(TAG, " ");

  return Object.entries(ENTITIES)
    .reduce((acc, [entity, char]) => acc.split(entity).join(char), text)
    .replace(/&#(\d+);/g, (_match, code: string) => String.fromCharCode(Number(code)))
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .trim();
}

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "ul",
  "ol",
  "li",
  "h2",
  "h3",
  "blockquote",
  "a",
]);

/**
 * Conservative sanitiser: keeps a small formatting whitelist, drops everything
 * else (including all attributes except safe anchor hrefs).
 */
export function sanitizeRichText(html: string): string {
  return html
    .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\/?([a-zA-Z0-9]+)([^>]*)>/g, (match, rawTag: string, attrs: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) return "";
      const closing = match.startsWith("</");
      if (closing) return `</${tag}>`;
      if (tag === "a") {
        const href = /href\s*=\s*["']([^"']*)["']/i.exec(attrs)?.[1] ?? "";
        return /^https?:\/\//i.test(href)
          ? `<a href="${href}" target="_blank" rel="noopener noreferrer">`
          : "<a>";
      }
      return tag === "br" ? "<br>" : `<${tag}>`;
    })
    .trim();
}

/** Plain text (or pasted text) converted to simple paragraph markup. */
export function plainTextToHtml(text: string): string {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  if (paragraphs.length === 0) return "";
  return paragraphs
    .map((block) => `<p>${escapeHtml(block).split("\n").join("<br>")}</p>`)
    .join("");
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Word count of the plain-text projection. */
export function richTextWordCount(html: string): number {
  const text = htmlToPlainText(html);
  return text ? text.split(/\s+/).length : 0;
}
