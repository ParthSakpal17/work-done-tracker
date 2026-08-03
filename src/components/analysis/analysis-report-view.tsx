import { ScorecardGrid } from "@/components/analysis/scorecard-grid";
import { SuggestionList } from "@/components/analysis/suggestion-list";
import { TERM_TONE, TermList } from "@/components/analysis/term-list";
import { InsightList, WeakSectionList } from "@/components/analysis/weak-sections";
import { ScoreRing, scoreLabel } from "@/components/score";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AnalysisRecord } from "@/lib/dto";

/**
 * The full analysis report. Shared by the analyze workflow's result step and the
 * saved report route so both render identically.
 */
export function AnalysisReportView({ analysis }: { analysis: AnalysisRecord }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <ScoreRing score={analysis.atsScore} label="ATS score" />
            <p className="font-display text-lg font-semibold">{scoreLabel(analysis.atsScore)}</p>
            <p className="text-xs text-muted-foreground">
              {analysis.provider ? `${analysis.provider} · ` : ""}
              {analysis.model || "—"}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>What this means</CardTitle>
            <CardDescription>{analysis.summary || "No summary was returned."}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-semibold text-foreground">Strengths</p>
              <InsightList
                items={analysis.strengths}
                tone="positive"
                emptyLabel="No specific strengths were highlighted."
              />
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-foreground">Weaknesses</p>
              <InsightList
                items={analysis.weaknesses}
                tone="negative"
                emptyLabel="No specific weaknesses were flagged."
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ScorecardGrid
          analysis={analysis}
          group="match"
          title="Match against this job"
          description="How closely your resume maps to the posting."
        />
        <ScorecardGrid
          analysis={analysis}
          group="quality"
          title="Resume quality"
          description="Mechanics that affect every application you send."
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Priority improvements</CardTitle>
          <CardDescription>Do these first — highest impact on your score.</CardDescription>
        </CardHeader>
        <CardContent>
          <SuggestionList
            suggestions={analysis.priorityImprovements}
            emptyLabel="No priority improvements were returned."
            numbered
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Missing skills</CardTitle>
            <CardDescription>Required skills your resume does not evidence.</CardDescription>
          </CardHeader>
          <CardContent>
            <TermList
              terms={analysis.missingSkills}
              tone={TERM_TONE.missing}
              emptyLabel="You evidence every skill this posting asks for."
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Missing keywords</CardTitle>
            <CardDescription>Add these wherever they are genuinely true for you.</CardDescription>
          </CardHeader>
          <CardContent>
            <TermList
              terms={analysis.missingKeywords}
              tone={TERM_TONE.missing}
              emptyLabel="Nothing important is missing. Nice."
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Matched keywords</CardTitle>
            <CardDescription>Terms from the posting already in your resume.</CardDescription>
          </CardHeader>
          <CardContent>
            <TermList
              terms={analysis.matchedKeywords}
              tone={TERM_TONE.matched}
              emptyLabel="No matched keywords were found."
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Weak sections</CardTitle>
            <CardDescription>Sections that hurt this application.</CardDescription>
          </CardHeader>
          <CardContent>
            <WeakSectionList
              sections={analysis.weakSections}
              emptyLabel="No weak sections were flagged."
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All recommendations</CardTitle>
          <CardDescription>Every suggested edit, prioritised.</CardDescription>
        </CardHeader>
        <CardContent>
          <SuggestionList
            suggestions={analysis.suggestions}
            emptyLabel="No suggestions were returned for this analysis."
          />
        </CardContent>
      </Card>
    </div>
  );
}
