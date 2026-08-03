/**
 * Deterministic keyword extraction. Runs without AI so the module still works
 * when the AI gateway is unavailable, and is reused by the AI enrichment path
 * as a baseline.
 */
import { htmlToPlainText } from "@/lib/jobs/rich-text";

const STOP_WORDS = new Set([
  "a","about","above","after","all","also","an","and","any","are","as","at","be","been","being","both","but","by",
  "can","could","did","do","does","each","etc","for","from","had","has","have","he","her","here","him","his","how",
  "i","if","in","into","is","it","its","just","may","me","might","more","most","must","my","no","nor","not","of",
  "off","on","one","only","or","other","our","out","over","own","per","plus","same","she","should","since","so",
  "some","such","than","that","the","their","them","then","there","these","they","this","those","through","to",
  "too","under","up","us","use","using","very","was","we","well","were","what","when","where","which","while",
  "who","will","with","within","without","would","you","your","role","team","work","working","join","looking",
  "ideal","candidate","company","job","position","opportunity","experience","years","year","ability","strong",
  "excellent","good","great","help","new","need","needs","required","preferred","responsibilities","requirements",
  "skills","plus","benefits","salary","apply","please","must","including","include","includes","across","support",
]);

/** Multi-word phrases worth preserving as single keywords. */
const PHRASES = [
  "machine learning","deep learning","data science","product management","project management",
  "customer success","user experience","user research","continuous integration","continuous delivery",
  "unit testing","test automation","version control","code review","agile methodology","scrum master",
  "cloud infrastructure","infrastructure as code","microservices architecture","rest api","graphql api",
  "ci cd","design system","stakeholder management","cross functional","go to market","account management",
];

function normalise(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9+#./\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type KeywordHit = { keyword: string; count: number };

/**
 * Ranked keyword hits for a job description (accepts rich text or plain text).
 */
export function extractKeywordHits(input: string, limit = 30): KeywordHit[] {
  const text = normalise(htmlToPlainText(input));
  if (!text) return [];

  const counts = new Map<string, number>();
  const bump = (key: string, by = 1) => counts.set(key, (counts.get(key) ?? 0) + by);

  for (const phrase of PHRASES) {
    const occurrences = text.split(phrase).length - 1;
    if (occurrences > 0) bump(phrase, occurrences * 2);
  }

  for (const raw of text.split(" ")) {
    const token = raw.replace(/^[-./]+|[-./]+$/g, "");
    if (token.length < 3 || token.length > 40) continue;
    if (STOP_WORDS.has(token)) continue;
    if (/^\d+$/.test(token)) continue;
    bump(token);
  }

  return Array.from(counts.entries())
    .map(([keyword, count]) => ({ keyword, count }))
    .sort((a, b) => b.count - a.count || a.keyword.localeCompare(b.keyword))
    .slice(0, limit);
}

/** Convenience wrapper returning keywords only. */
export function extractKeywords(input: string, limit = 30): string[] {
  return extractKeywordHits(input, limit).map((hit) => hit.keyword);
}

/** Case-insensitive dedupe that keeps the first spelling seen. */
export function dedupeKeywords(values: string[], limit = 60): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const trimmed = value.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
    if (result.length >= limit) break;
  }
  return result;
}
