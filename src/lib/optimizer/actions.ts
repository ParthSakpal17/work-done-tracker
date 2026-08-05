/**
 * The optimizer action catalog. Client-safe (no AI, no I/O) so the UI, the
 * service layer and the prompt builder all read the same source of truth.
 * Adding an action never touches the repository or the UI wiring.
 */
import type { OptimizerActionId } from "@/lib/schemas";

export type OptimizerActionDefinition = {
  id: OptimizerActionId;
  label: string;
  /** One-line explanation shown on the action button. */
  description: string;
  /** Directive appended to the system prompt for this action. */
  instruction: string;
  /** Whether the model rewrites the whole document or one section. */
  scope: "document" | "section";
};

export const OPTIMIZER_ACTION_LIST: OptimizerActionDefinition[] = [
  {
    id: "rewrite_full",
    label: "Rewrite resume",
    description: "Full rewrite, tightened and targeted at the role.",
    instruction:
      "Rewrite the entire resume end to end. Keep every real fact, employer, date and metric, but restructure and rephrase for impact and ATS parsing. Preserve a clean plain-text layout with clear section headings and hyphen bullets.",
    scope: "document",
  },
  {
    id: "improve_summary",
    label: "Improve summary",
    description: "Sharper professional summary in 2-3 lines.",
    instruction:
      "Rewrite only the summary / profile / objective section into 2-3 punchy sentences that state seniority, core stack and the strongest proof point. If no summary exists, add one at the very top. Leave every other section byte-for-byte unchanged.",
    scope: "section",
  },
  {
    id: "improve_experience",
    label: "Improve experience",
    description: "Achievement-led work history with real outcomes.",
    instruction:
      "Rewrite only the experience / employment section. Convert duty statements into achievement statements led by strong verbs, keeping employers, titles and dates exactly as written. Never invent numbers — only surface metrics already present. Leave every other section unchanged.",
    scope: "section",
  },
  {
    id: "improve_projects",
    label: "Improve projects",
    description: "Projects that show scope, stack and result.",
    instruction:
      "Rewrite only the projects / portfolio section so each entry states the problem, the stack used and the outcome. Keep project names and technologies truthful. Leave every other section unchanged.",
    scope: "section",
  },
  {
    id: "improve_skills",
    label: "Improve skills",
    description: "Grouped, scannable, ATS-readable skill lists.",
    instruction:
      "Rewrite only the skills section. Group skills into short labelled clusters (for example Languages, Frameworks, Cloud & DevOps, Tools) as comma-separated plain text. Keep only skills the resume already evidences, plus job-relevant synonyms of those same skills. Leave every other section unchanged.",
    scope: "section",
  },
  {
    id: "improve_bullets",
    label: "Improve bullet points",
    description: "Every bullet: verb, action, measurable result.",
    instruction:
      "Rewrite every bullet point in the resume to the pattern strong-verb + what you did + measurable or qualitative result. Keep one line per bullet, keep them under about 200 characters, and keep the section structure identical.",
    scope: "document",
  },
  {
    id: "ats_wording",
    label: "ATS-friendly wording",
    description: "Standard headings and parser-safe phrasing.",
    instruction:
      "Rewrite the resume for maximum ATS parseability: standard section headings (Summary, Experience, Education, Skills, Projects), no tables, columns, symbols or graphics, plain hyphen bullets, spelled-out job titles, and industry-standard terminology alongside acronyms (for example \"Continuous Integration (CI)\"). Preserve all content.",
    scope: "document",
  },
  {
    id: "remove_weak_words",
    label: "Remove weak words",
    description: "Strip filler like “responsible for”.",
    instruction:
      "Remove every weak or filler construction (responsible for, worked on, helped with, assisted with, duties included, involved in, team player, hard worker, detail oriented, various, several, etc.) and replace each with a direct, specific statement. Change nothing else about the content or structure.",
    scope: "document",
  },
  {
    id: "keyword_density",
    label: "Increase keyword density",
    description: "Weave in missing job keywords honestly.",
    instruction:
      "Increase coverage of the target job's keywords by naturally weaving the listed missing terms into the summary, skills and relevant bullets — but only where the candidate's existing experience genuinely supports the term. Never fabricate experience and never keyword-stuff: each term should read naturally and appear at most twice.",
    scope: "document",
  },
  {
    id: "improve_readability",
    label: "Improve readability",
    description: "Shorter sentences, cleaner scanning.",
    instruction:
      "Improve readability without changing meaning: shorter sentences, active voice, consistent tense, no nested clauses, consistent punctuation and capitalisation, and consistent bullet length. Keep all sections and facts.",
    scope: "document",
  },
];

export const OPTIMIZER_ACTIONS_BY_ID: Record<OptimizerActionId, OptimizerActionDefinition> =
  OPTIMIZER_ACTION_LIST.reduce(
    (map, action) => ({ ...map, [action.id]: action }),
    {} as Record<OptimizerActionId, OptimizerActionDefinition>,
  );

/** Human label for any stored revision action, AI-driven or not. */
export function revisionActionLabel(action: string): string {
  if (action === "base") return "Original resume";
  if (action === "manual") return "Manual edit";
  if (action === "revert") return "Reverted";
  return OPTIMIZER_ACTIONS_BY_ID[action as OptimizerActionId]?.label ?? action;
}
