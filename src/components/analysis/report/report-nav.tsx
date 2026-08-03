import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "ats-score", label: "ATS score" },
  { id: "charts", label: "Charts" },
  { id: "keywords", label: "Keywords" },
  { id: "skills", label: "Skills" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "formatting", label: "Formatting" },
  { id: "grammar", label: "Grammar" },
  { id: "suggestions", label: "Suggestions" },
  { id: "resume-preview", label: "Resume" },
  { id: "job-preview", label: "Job description" },
  { id: "timeline", label: "Timeline" },
  { id: "checklist", label: "Checklist" },
  { id: "compare", label: "Compare" },
];

/** Sticky in-page section navigation for the report. */
export function ReportNav({ className }: { className?: string }) {
  return (
    <nav
      aria-label="Report sections"
      className={cn(
        "sticky top-2 z-10 -mx-1 flex gap-1 overflow-x-auto rounded-full border border-border bg-card/85 p-1 backdrop-blur print:hidden",
        className,
      )}
    >
      {SECTIONS.map((section) => (
        <Link
          key={section.id}
          to="."
          hash={section.id}
          className="whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          {section.label}
        </Link>
      ))}
    </nav>
  );
}
