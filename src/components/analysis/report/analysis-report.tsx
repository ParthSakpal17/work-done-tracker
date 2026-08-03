import {
  BadgeCheck,
  Briefcase,
  GraduationCap,
  KeyRound,
  LayoutTemplate,
  Lightbulb,
  SpellCheck,
} from "lucide-react";

import { AnalysisTimeline } from "@/components/analysis/report/analysis-timeline";
import { DimensionSection } from "@/components/analysis/report/dimension-section";
import { JobPreviewSection, ResumePreviewSection } from "@/components/analysis/report/document-previews";
import { ImprovementChecklist } from "@/components/analysis/report/improvement-checklist";
import { ReportCharts } from "@/components/analysis/report/report-charts";
import { ReportNav } from "@/components/analysis/report/report-nav";
import { ReportOverview } from "@/components/analysis/report/report-overview";
import { ReportSection } from "@/components/analysis/report/report-section";
import { VersionCompare } from "@/components/analysis/report/version-compare";
import { SuggestionList } from "@/components/analysis/suggestion-list";
import { TERM_TONE, TermList } from "@/components/analysis/term-list";
import { WeakSectionList } from "@/components/analysis/weak-sections";
import type { AnalysisDetail } from "@/lib/dto";

/**
 * The full premium report. Each block is an independent, reusable section so
 * they can be reordered or embedded elsewhere without touching the others.
 */
export function AnalysisReport({ detail }: { detail: AnalysisDetail }) {
  const { analysis, previous, timeline, resume, job } = detail;
  const runIndex = timeline.findIndex((entry) => entry.id === analysis.id);

  return (
    <div className="space-y-4">
      <ReportNav />

      <ReportOverview
        analysis={analysis}
        previous={previous}
        runNumber={runIndex >= 0 ? runIndex + 1 : 1}
        runCount={Math.max(timeline.length, 1)}
      />

      <ReportCharts analysis={analysis} />

      <DimensionSection
        id="keywords"
        title="Keyword match"
        description="The ATS terms this posting screens for, and how your resume covers them."
        analysis={analysis}
        dimensionKeys={["keyword"]}
        icon={<KeyRound className="size-4 text-primary" aria-hidden="true" />}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-semibold text-foreground">Matched keywords</p>
            <TermList
              terms={analysis.matchedKeywords}
              tone={TERM_TONE.matched}
              emptyLabel="No matched keywords were found."
            />
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-foreground">Missing keywords</p>
            <TermList
              terms={analysis.missingKeywords}
              tone={TERM_TONE.missing}
              emptyLabel="Nothing important is missing. Nice."
            />
          </div>
        </div>
      </DimensionSection>

      <DimensionSection
        id="skills"
        title="Skills match"
        description="Overlap with the required and preferred skills for this role."
        analysis={analysis}
        dimensionKeys={["skills", "project"]}
        icon={<BadgeCheck className="size-4 text-primary" aria-hidden="true" />}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-semibold text-foreground">Skills you evidence</p>
            <TermList
              terms={(job?.requiredSkills ?? []).filter(
                (skill) =>
                  !analysis.missingSkills.some(
                    (missing) => missing.toLowerCase() === skill.toLowerCase(),
                  ),
              )}
              tone={TERM_TONE.matched}
              emptyLabel="No required skills were captured for this posting."
            />
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-foreground">Missing skills</p>
            <TermList
              terms={analysis.missingSkills}
              tone={TERM_TONE.missing}
              emptyLabel="You evidence every skill this posting asks for."
            />
          </div>
        </div>
      </DimensionSection>

      <div className="grid gap-4 lg:grid-cols-2">
        <DimensionSection
          id="experience"
          title="Experience match"
          description="Seniority, years and domain relevance against the posting."
          analysis={analysis}
          dimensionKeys={["experience"]}
          icon={<Briefcase className="size-4 text-primary" aria-hidden="true" />}
        >
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Required level
              </dt>
              <dd className="font-medium text-foreground">
                {job?.minExperienceYears ? `${job.minExperienceYears}+ years` : "Unspecified"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Responsibilities listed
              </dt>
              <dd className="font-medium text-foreground">{job?.responsibilities.length ?? 0}</dd>
            </div>
          </dl>
        </DimensionSection>

        <DimensionSection
          id="education"
          title="Education"
          description="Fit against the stated education requirement."
          analysis={analysis}
          dimensionKeys={["education"]}
          icon={<GraduationCap className="size-4 text-primary" aria-hidden="true" />}
        >
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Requirement: </span>
            {job?.education?.trim() || "The posting does not state an education requirement."}
          </p>
        </DimensionSection>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DimensionSection
          id="formatting"
          title="Formatting"
          description="How cleanly an ATS can parse your structure."
          analysis={analysis}
          dimensionKeys={["formatting", "readability"]}
          icon={<LayoutTemplate className="size-4 text-primary" aria-hidden="true" />}
        >
          <WeakSectionList
            sections={analysis.weakSections}
            emptyLabel="No structural problems were flagged."
          />
        </DimensionSection>

        <DimensionSection
          id="grammar"
          title="Grammar"
          description="Language mechanics and bullet strength."
          analysis={analysis}
          dimensionKeys={["grammar", "actionVerb"]}
          icon={<SpellCheck className="size-4 text-primary" aria-hidden="true" />}
        >
          <p className="text-sm text-muted-foreground">
            Strong bullets lead with an action verb and end in a measurable outcome. Anything below
            75 here is usually a quick, high-value fix.
          </p>
        </DimensionSection>
      </div>

      <ReportSection
        id="suggestions"
        title="Suggestions"
        description="Priority fixes first, then every remaining recommendation."
        icon={<Lightbulb className="size-4 text-primary" aria-hidden="true" />}
        contentClassName="space-y-6"
      >
        <div>
          <p className="mb-3 text-sm font-semibold text-foreground">Priority improvements</p>
          <SuggestionList
            suggestions={analysis.priorityImprovements}
            emptyLabel="No priority improvements were returned."
            numbered
          />
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold text-foreground">All recommendations</p>
          <SuggestionList
            suggestions={analysis.suggestions}
            emptyLabel="No suggestions were returned for this analysis."
          />
        </div>
      </ReportSection>

      <ResumePreviewSection preview={resume} resumeName={analysis.resumeName} />
      <JobPreviewSection job={job} jobTitle={analysis.jobTitle} />

      <AnalysisTimeline timeline={timeline} currentId={analysis.id} />
      <ImprovementChecklist analysis={analysis} />
      <VersionCompare analysis={analysis} previous={previous} />
    </div>
  );
}
