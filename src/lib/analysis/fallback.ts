/**
 * Deterministic analysis used when the AI provider cannot return a usable
 * result. Pure functions only: keyword overlap plus the mechanical resume
 * metrics, so a run always produces an honest report instead of an error.
 */
import { computeAtsScore, type ResumeMetrics } from "@/lib/analysis/metrics";
import { extractKeywordHits } from "@/lib/jobs/keywords";
import type { AnalysisResult, Suggestion } from "@/lib/schemas";

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

function contains(haystack: string, keyword: string): boolean {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(haystack);
}

/** Heuristic, provider-free evaluation of a resume against a job description. */
export function buildHeuristicAnalysis(params: {
  resumeText: string;
  jobTitle: string;
  jobDescription: string;
  metrics: ResumeMetrics;
}): AnalysisResult {
  const { metrics } = params;
  const resume = params.resumeText.toLowerCase();
  const hits = extractKeywordHits(`${params.jobTitle}\n${params.jobDescription}`, 40);

  const matched: string[] = [];
  const missing: string[] = [];
  let matchedWeight = 0;
  let totalWeight = 0;

  for (const hit of hits) {
    totalWeight += hit.count;
    if (contains(resume, hit.keyword)) {
      matched.push(hit.keyword);
      matchedWeight += hit.count;
    } else {
      missing.push(hit.keyword);
    }
  }

  const coverage = totalWeight > 0 ? matchedWeight / totalWeight : 0;
  const keyword = clamp(coverage * 100);
  // Skills track keyword coverage but are stricter about outright gaps.
  const skills = clamp(keyword - Math.min(20, missing.length * 1.5));
  const experience = clamp(45 + coverage * 40 + Math.min(10, metrics.bulletCount));
  const education = metrics.missingSections.includes("Education") ? 40 : 75;
  const project = metrics.missingSections.includes("Projects") ? 40 : 70;

  const ats = computeAtsScore({
    keyword,
    skills,
    experience,
    education,
    project,
    grammar: metrics.grammarScore,
    formatting: metrics.formattingScore,
    readability: metrics.readabilityScore,
    actionVerb: metrics.actionVerbScore,
  });

  const strengths: string[] = [];
  if (matched.length > 0) strengths.push(`Covers ${matched.length} terms from the posting`);
  if (metrics.quantifiedBulletRatio >= 0.3) strengths.push("Several bullets include measurable results");
  if (metrics.missingSections.length === 0) strengths.push("All standard resume sections were detected");

  const weaknesses: string[] = [];
  if (missing.length > 0) weaknesses.push(`${missing.length} job terms are not evidenced`);
  if (metrics.weakPhrases.length > 0) weaknesses.push(`Weak phrasing: ${metrics.weakPhrases.slice(0, 3).join(", ")}`);
  if (metrics.quantifiedBulletRatio < 0.3) weaknesses.push("Few bullets are quantified with numbers or metrics");
  if (metrics.wordCount < 250) weaknesses.push("The resume is short for the level of detail recruiters expect");

  const weakSections = metrics.missingSections.map((section) => ({
    section,
    issue: "This section was not detected, so ATS parsers may skip it entirely.",
    severity: "high" as const,
  }));

  const suggestions: Suggestion[] = [];
  if (missing.length > 0) {
    suggestions.push({
      title: "Add the missing job keywords",
      detail: `Work these terms into your experience or skills where they are true: ${missing
        .slice(0, 12)
        .join(", ")}.`,
      priority: "high",
    });
  }
  if (metrics.quantifiedBulletRatio < 0.5) {
    suggestions.push({
      title: "Quantify your bullet points",
      detail:
        "Add numbers, percentages, timeframes or scale to each achievement so impact is measurable at a glance.",
      priority: "high",
    });
  }
  if (metrics.weakPhrases.length > 0) {
    suggestions.push({
      title: "Replace weak phrasing with action verbs",
      detail: `Rewrite bullets that start with ${metrics.weakPhrases
        .slice(0, 3)
        .join(", ")} using verbs such as led, built, shipped or reduced.`,
      priority: "medium",
    });
  }
  for (const section of metrics.missingSections) {
    suggestions.push({
      title: `Add a clear "${section}" section`,
      detail: `Use a plain "${section}" heading so both ATS parsers and recruiters can find it.`,
      priority: "medium",
    });
  }
  if (suggestions.length === 0) {
    suggestions.push({
      title: "Re-run the analysis for detailed AI feedback",
      detail:
        "The mechanical checks found no major issues. Run the analysis again to get AI-written recommendations.",
      priority: "low",
    });
  }

  return {
    ats_score: ats,
    keyword_score: keyword,
    skills_score: skills,
    experience_score: experience,
    education_score: education,
    project_score: project,
    grammar_score: metrics.grammarScore,
    formatting_score: metrics.formattingScore,
    readability_score: metrics.readabilityScore,
    action_verb_score: metrics.actionVerbScore,
    matched_keywords: matched.slice(0, 40),
    missing_keywords: missing.slice(0, 40),
    missing_skills: missing.slice(0, 20),
    strengths: strengths.slice(0, 12),
    weaknesses: weaknesses.slice(0, 12),
    weak_sections: weakSections.slice(0, 14),
    suggestions: suggestions.slice(0, 12),
    priority_improvements: suggestions.slice(0, 4),
    summary: `Scored offline against "${params.jobTitle}" using keyword coverage and resume quality checks because the AI model did not return a usable result. Your resume covers ${matched.length} of ${hits.length} important terms from the posting. Re-run the analysis for full AI written feedback.`,
  };
}
