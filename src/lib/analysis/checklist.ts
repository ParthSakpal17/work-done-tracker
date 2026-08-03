import type { AnalysisRecord } from "@/lib/dto";
import { SEVERITY_ORDER } from "@/lib/analysis/scorecard";
import type { Suggestion } from "@/lib/schemas";

export type ChecklistItem = {
  id: string;
  title: string;
  detail: string;
  priority: Suggestion["priority"];
  /** Where the item came from, shown as a provenance badge. */
  source: "priority" | "recommendation" | "weak section" | "missing skill" | "missing keyword";
};

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

/**
 * Derives the actionable checklist from an analysis. Pure business logic so the
 * UI, the PDF report and any future export share one definition of "what to fix".
 */
export function buildChecklist(analysis: AnalysisRecord): ChecklistItem[] {
  const items: ChecklistItem[] = [
    ...analysis.priorityImprovements.map((item) => ({
      id: `priority-${slug(item.title)}`,
      title: item.title,
      detail: item.detail,
      priority: item.priority,
      source: "priority" as const,
    })),
    ...analysis.suggestions.map((item) => ({
      id: `suggestion-${slug(item.title)}`,
      title: item.title,
      detail: item.detail,
      priority: item.priority,
      source: "recommendation" as const,
    })),
    ...analysis.weakSections.map((section) => ({
      id: `section-${slug(section.section)}`,
      title: `Rework the ${section.section} section`,
      detail: section.issue,
      priority: section.severity,
      source: "weak section" as const,
    })),
    ...analysis.missingSkills.map((skill) => ({
      id: `skill-${slug(skill)}`,
      title: `Evidence "${skill}"`,
      detail: "Add a bullet that proves this skill with a concrete outcome.",
      priority: "high" as const,
      source: "missing skill" as const,
    })),
    ...analysis.missingKeywords.slice(0, 12).map((keyword) => ({
      id: `keyword-${slug(keyword)}`,
      title: `Add the keyword "${keyword}"`,
      detail: "Use it naturally where it is genuinely true for you.",
      priority: "medium" as const,
      source: "missing keyword" as const,
    })),
  ];

  const seen = new Set<string>();
  return items
    .filter((item) => {
      if (!item.title.trim() || seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    })
    .sort((a, b) => SEVERITY_ORDER[a.priority] - SEVERITY_ORDER[b.priority]);
}
