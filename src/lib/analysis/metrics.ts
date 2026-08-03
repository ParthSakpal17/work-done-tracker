/**
 * Deterministic resume quality metrics. Pure functions, no AI and no I/O, so
 * they are reusable in services, tests and the browser, and act as a floor when
 * a provider returns weak signals for the mechanical dimensions.
 */

const ACTION_VERBS = [
  "achieved", "accelerated", "architected", "automated", "built", "created", "cut", "delivered",
  "designed", "developed", "drove", "eliminated", "engineered", "expanded", "generated", "grew",
  "implemented", "improved", "increased", "initiated", "launched", "led", "managed", "migrated",
  "mentored", "negotiated", "optimised", "optimized", "owned", "pioneered", "reduced", "refactored",
  "resolved", "scaled", "shipped", "simplified", "spearheaded", "standardised", "standardized",
  "streamlined", "strengthened", "transformed",
];

const WEAK_PHRASES = [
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
];

const SECTION_PATTERNS: { section: string; pattern: RegExp }[] = [
  { section: "Summary", pattern: /\b(summary|profile|objective|about me)\b/i },
  { section: "Experience", pattern: /\b(experience|employment|work history|professional)\b/i },
  { section: "Education", pattern: /\b(education|academic|degree|university)\b/i },
  { section: "Skills", pattern: /\b(skills|technologies|technical stack|competencies)\b/i },
  { section: "Projects", pattern: /\b(projects?|portfolio|open source)\b/i },
  { section: "Contact", pattern: /(@|\+\d{1,3}[\s-]?\d|linkedin\.com|github\.com)/i },
];

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

export type ResumeMetrics = {
  wordCount: number;
  bulletCount: number;
  /** 0-100 mechanical scores derived from the resume text alone. */
  grammarScore: number;
  formattingScore: number;
  readabilityScore: number;
  actionVerbScore: number;
  quantifiedBulletRatio: number;
  missingSections: string[];
  weakPhrases: string[];
};

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function syllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (clean.length <= 3) return 1;
  const groups = clean
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "")
    .replace(/^y/, "")
    .match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
}

/** Flesch reading ease, remapped so resume-appropriate prose scores well. */
function readability(text: string): number {
  const words = text.match(/[A-Za-z][A-Za-z'-]*/g) ?? [];
  const lines = sentences(text);
  if (words.length < 30 || lines.length === 0) return 50;

  const wordsPerSentence = words.length / lines.length;
  const syllablesPerWord = words.reduce((total, word) => total + syllables(word), 0) / words.length;
  const flesch = 206.835 - 1.015 * wordsPerSentence - 84.6 * syllablesPerWord;

  // Resumes read tersely; 30-70 Flesch is the healthy band for this document type.
  if (flesch >= 30 && flesch <= 70) return clamp(78 + (Math.min(flesch, 55) - 30) * 0.4);
  if (flesch > 70) return clamp(88 - (flesch - 70) * 0.6);
  return clamp(50 + flesch * 0.8);
}

function grammar(text: string): number {
  const words = text.match(/[A-Za-z][A-Za-z'-]*/g) ?? [];
  if (words.length < 30) return 50;

  let penalty = 0;
  const doubleSpaces = (text.match(/\S {2,}\S/g) ?? []).length;
  const missingSpaceAfterPunctuation = (text.match(/[a-z][.,;:][A-Za-z]/g) ?? []).length;
  const repeatedWords = (text.match(/\b(\w+)\s+\1\b/gi) ?? []).length;
  const lowercaseSentenceStarts = sentences(text).filter((line) => /^[a-z]/.test(line)).length;
  const strayPunctuation = (text.match(/[!?]{2,}|\.{4,}/g) ?? []).length;

  penalty += Math.min(12, doubleSpaces * 0.6);
  penalty += Math.min(18, missingSpaceAfterPunctuation * 1.2);
  penalty += Math.min(15, repeatedWords * 3);
  penalty += Math.min(20, lowercaseSentenceStarts * 1.5);
  penalty += Math.min(10, strayPunctuation * 3);

  return clamp(97 - penalty);
}

function formatting(text: string, missingSections: string[], bulletCount: number): number {
  const words = text.match(/\S+/g) ?? [];
  let score = 96;

  score -= missingSections.length * 9;
  if (bulletCount === 0) score -= 18;
  else if (bulletCount < 5) score -= 8;

  if (words.length < 250) score -= 14;
  if (words.length > 1200) score -= 10;

  // Tables/columns and graphics commonly break ATS parsing; these are their traces.
  const suspiciousRuns = (text.match(/\t{2,}| {6,}/g) ?? []).length;
  score -= Math.min(14, suspiciousRuns * 1.5);

  const allCapsLines = text
    .split(/\n+/)
    .filter((line) => line.trim().length > 12 && line === line.toUpperCase()).length;
  score -= Math.min(10, allCapsLines * 2);

  return clamp(score);
}

function actionVerbs(text: string, bulletCount: number): { score: number; weak: string[] } {
  const lower = text.toLowerCase();
  const hits = ACTION_VERBS.filter((verb) => new RegExp(`\\b${verb}`, "i").test(lower)).length;
  const weak = WEAK_PHRASES.filter((phrase) => lower.includes(phrase));

  const coverage = bulletCount > 0 ? Math.min(1, hits / Math.max(4, bulletCount * 0.6)) : hits / 8;
  const score = clamp(45 + coverage * 55 - weak.length * 6);
  return { score, weak };
}

export function computeResumeMetrics(resumeText: string): ResumeMetrics {
  const text = resumeText.replace(/\r/g, "");
  const wordCount = (text.match(/\S+/g) ?? []).length;
  const bulletLines = text
    .split(/\n+/)
    .filter((line) => /^\s*([-•*·▪]|\d+[.)])\s+/.test(line));
  const bulletCount = bulletLines.length;

  const missingSections = SECTION_PATTERNS.filter(({ pattern }) => !pattern.test(text)).map(
    ({ section }) => section,
  );

  const quantified = bulletLines.filter((line) => /\d|%|\$|€|£/.test(line)).length;
  const verbs = actionVerbs(text, bulletCount);

  return {
    wordCount,
    bulletCount,
    grammarScore: grammar(text),
    formattingScore: formatting(text, missingSections, bulletCount),
    readabilityScore: readability(text),
    actionVerbScore: verbs.score,
    quantifiedBulletRatio: bulletCount > 0 ? quantified / bulletCount : 0,
    missingSections,
    weakPhrases: verbs.weak,
  };
}

/**
 * Blends a model score with the deterministic measurement so mechanical
 * dimensions cannot drift far from what the document actually contains.
 */
export function blendScore(modelScore: number, measuredScore: number, modelWeight = 0.6): number {
  return clamp(modelScore * modelWeight + measuredScore * (1 - modelWeight));
}

/** Weighted overall ATS score, used when a provider returns an implausible one. */
export function computeAtsScore(scores: {
  keyword: number;
  skills: number;
  experience: number;
  education: number;
  project: number;
  grammar: number;
  formatting: number;
  readability: number;
  actionVerb: number;
}): number {
  const weights: [number, number][] = [
    [scores.keyword, 0.24],
    [scores.skills, 0.22],
    [scores.experience, 0.18],
    [scores.education, 0.06],
    [scores.project, 0.08],
    [scores.grammar, 0.06],
    [scores.formatting, 0.08],
    [scores.readability, 0.04],
    [scores.actionVerb, 0.04],
  ];
  return clamp(weights.reduce((total, [value, weight]) => total + value * weight, 0));
}
