/**
 * Deterministic, provider-free rewrite used when the AI is unavailable, so an
 * optimize run degrades into a smaller real improvement instead of an error.
 */
import type { OptimizerActionId } from "@/lib/schemas";

const REPLACEMENTS: [RegExp, string][] = [
  [/\bwas responsible for\b/gi, "Owned"],
  [/\bresponsible for\b/gi, "Owned"],
  [/\bworked on\b/gi, "Delivered"],
  [/\bhelped with\b/gi, "Supported"],
  [/\bassisted with\b/gi, "Supported"],
  [/\bduties included\b/gi, "Delivered"],
  [/\bwas involved in\b/gi, "Contributed to"],
  [/\binvolved in\b/gi, "Contributed to"],
  [/\butilized\b/gi, "used"],
  [/\bfamiliar with\b/gi, "experienced with"],
  [/\bexposure to\b/gi, "experience with"],
  [/\bteam player\b/gi, "collaborative engineer"],
  [/\bhard worker\b/gi, "consistently high output"],
  [/\bdetail[- ]oriented\b/gi, "precise"],
  [/\ba lot of\b/gi, "extensive"],
];

const BULLET_PREFIX = /^\s*([-•*·▪]|\d+[.)])\s+/;

function tidyWhitespace(text: string): string {
  return text
    .replace(/\r/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((line) => line.replace(/\s+$/, ""))
    .join("\n");
}

function normaliseBullets(text: string): string {
  return text
    .split("\n")
    .map((line) => (BULLET_PREFIX.test(line) ? `- ${line.replace(BULLET_PREFIX, "").trim()}` : line))
    .join("\n");
}

function capitaliseLines(text: string): string {
  return text
    .split("\n")
    .map((line) => {
      const trimmed = line.replace(BULLET_PREFIX, "");
      if (!trimmed) return line;
      const prefix = line.slice(0, line.length - trimmed.length);
      return `${prefix}${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1)}`;
    })
    .join("\n");
}

export type HeuristicRewrite = {
  content: string;
  changes: string[];
  weakWordsRemoved: string[];
};

/** Best-effort mechanical improvement for the requested action. */
export function applyHeuristicRewrite(
  content: string,
  action: OptimizerActionId,
): HeuristicRewrite {
  const removed: string[] = [];
  let next = content;

  for (const [pattern, replacement] of REPLACEMENTS) {
    const matches = next.match(pattern);
    if (matches && matches.length > 0) {
      removed.push(matches[0]!.toLowerCase());
      next = next.replace(pattern, replacement);
    }
  }

  next = tidyWhitespace(normaliseBullets(next));
  if (action === "improve_readability" || action === "improve_bullets" || action === "ats_wording") {
    next = capitaliseLines(next);
  }

  const changes: string[] = [];
  if (removed.length > 0) {
    changes.push(`Replaced ${removed.length} weak phrase${removed.length === 1 ? "" : "s"} with direct wording.`);
  }
  changes.push("Normalised bullet markers, spacing and blank lines for ATS parsing.");
  changes.push("Generated offline because the AI provider was unavailable — re-run for a full rewrite.");

  return { content: next, changes, weakWordsRemoved: Array.from(new Set(removed)) };
}
