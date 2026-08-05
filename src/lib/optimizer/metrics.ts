/**
 * Deterministic optimizer metrics. Pure functions, shared by the service layer
 * (to stamp every revision) and the UI (to show live deltas while editing).
 */
import { computeResumeMetrics } from "@/lib/analysis/metrics";
import type { OptimizationMetrics } from "@/lib/dto";

const WEAK_PATTERNS = [
  "responsible for",
  "worked on",
  "helped with",
  "assisted with",
  "duties included",
  "involved in",
  "team player",
  "hard worker",
  "detail oriented",
  "detail-oriented",
  "various",
  "several",
  "utilized",
  "a lot of",
  "familiar with",
  "exposure to",
];

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

/** Weak filler phrases present in the text, with how often each occurs. */
export function findWeakPhrases(text: string): { phrase: string; count: number }[] {
  const lower = text.toLowerCase();
  return WEAK_PATTERNS.map((phrase) => ({
    phrase,
    count: lower.split(phrase).length - 1,
  })).filter((item) => item.count > 0);
}

function normaliseTerm(term: string) {
  return term.trim().toLowerCase();
}

/** Which target keywords appear in the text, and which are still missing. */
export function matchKeywords(text: string, keywords: string[]) {
  const lower = text.toLowerCase();
  const matched: string[] = [];
  const missing: string[] = [];
  const seen = new Set<string>();

  for (const keyword of keywords) {
    const term = normaliseTerm(keyword);
    if (!term || seen.has(term)) continue;
    seen.add(term);
    if (lower.includes(term)) matched.push(keyword.trim());
    else missing.push(keyword.trim());
  }

  return { matched, missing };
}

/**
 * Full metric snapshot for one revision. `keywords` are the target job's terms;
 * pass an empty list for a session with no job attached.
 */
export function computeOptimizationMetrics(
  text: string,
  keywords: string[] = [],
): OptimizationMetrics {
  const base = computeResumeMetrics(text);
  const weak = findWeakPhrases(text);
  const weakPhraseCount = weak.reduce((total, item) => total + item.count, 0);
  const { matched, missing } = matchKeywords(text, keywords);

  const totalKeywords = matched.length + missing.length;
  const keywordCoverage = totalKeywords > 0 ? clamp((matched.length / totalKeywords) * 100) : 0;
  const density =
    base.wordCount > 0 ? Number(((matched.length / base.wordCount) * 100).toFixed(2)) : 0;

  return {
    wordCount: base.wordCount,
    bulletCount: base.bulletCount,
    quantifiedBulletRatio: Number(base.quantifiedBulletRatio.toFixed(2)),
    weakPhraseCount,
    weakPhrases: weak.map((item) => item.phrase),
    readabilityScore: base.readabilityScore,
    actionVerbScore: base.actionVerbScore,
    formattingScore: base.formattingScore,
    grammarScore: base.grammarScore,
    missingSections: base.missingSections,
    keywordCoverage,
    keywordDensity: density,
    matchedKeywords: matched.slice(0, 60),
    missingKeywords: missing.slice(0, 60),
    /** Single headline number so revisions can be ranked in the UI. */
    optimizationScore: clamp(
      keywordCoverage * 0.3 +
        base.actionVerbScore * 0.2 +
        base.readabilityScore * 0.15 +
        base.formattingScore * 0.15 +
        base.grammarScore * 0.1 +
        Math.max(0, 100 - weakPhraseCount * 12) * 0.1,
    ),
  };
}

/** Empty snapshot used when a revision predates metric stamping. */
export function emptyOptimizationMetrics(): OptimizationMetrics {
  return computeOptimizationMetrics("", []);
}
