import type { AnalysisRecord } from "@/lib/dto";

/**
 * Single source of truth for the scorecard dimensions. Shared by the report UI,
 * the analyze workflow and the PDF builder so a new dimension is added once.
 */
export type ScoreDimension = {
  key: string;
  label: string
  ;
  /** What the score measures, in candidate-facing language. */
  help: string;
  group: "match" | "quality";
  select: (analysis: AnalysisRecord) => number;
};

export const SCORE_DIMENSIONS: ScoreDimension[] = [
  {
    key: "keyword",
    label: "Keywords",
    help: "Coverage of the ATS terms this posting screens for.",
    group: "match",
    select: (a) => a.keywordScore,
  },
  {
    key: "skills",
    label: "Skills match",
    help: "Overlap with the required and preferred skills.",
    group: "match",
    select: (a) => a.skillsScore,
  },
  {
    key: "experience",
    label: "Experience match",
    help: "Seniority, years and domain relevance.",
    group: "match",
    select: (a) => a.experienceScore,
  },
  {
    key: "education",
    label: "Education match",
    help: "Fit against the stated education requirement.",
    group: "match",
    select: (a) => a.educationScore,
  },
  {
    key: "project",
    label: "Project match",
    help: "Relevance and depth of your project evidence.",
    group: "match",
    select: (a) => a.projectScore,
  },
  {
    key: "grammar",
    label: "Grammar",
    help: "Spelling, grammar and punctuation quality.",
    group: "quality",
    select: (a) => a.grammarScore,
  },
  {
    key: "formatting",
    label: "Formatting",
    help: "How cleanly an ATS can parse your structure.",
    group: "quality",
    select: (a) => a.formattingScore,
  },
  {
    key: "readability",
    label: "Readability",
    help: "How quickly a human reviewer can scan it.",
    group: "quality",
    select: (a) => a.readabilityScore,
  },
  {
    key: "actionVerb",
    label: "Action verbs",
    help: "Strong, quantified, achievement-led bullets.",
    group: "quality",
    select: (a) => a.actionVerbScore,
  },
];

export function scoreDimensions(
  analysis: AnalysisRecord,
  group?: ScoreDimension["group"],
): { key: string; label: string; help: string; score: number }[] {
  return SCORE_DIMENSIONS.filter((dimension) => !group || dimension.group === group).map(
    (dimension) => ({
      key: dimension.key,
      label: dimension.label,
      help: dimension.help,
      score: dimension.select(analysis),
    }),
  );
}

export const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 } as const;
