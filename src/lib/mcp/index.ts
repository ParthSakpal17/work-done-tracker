import { auth, defineMcp } from "@lovable.dev/mcp-js";

import createJobDescriptionTool from "./tools/create-job-description";
import getAnalysisTool from "./tools/get-analysis";
import listAnalysesTool from "./tools/list-analyses";
import listJobDescriptionsTool from "./tools/list-job-descriptions";
import listResumesTool from "./tools/list-resumes";

// The OAuth issuer must be the direct Supabase host; the project ref is the only
// value that survives publish unchanged, and Vite inlines it at build time.
const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "resumerank-ai",
  title: "ResumeRank AI",
  version: "0.1.0",
  instructions:
    "Tools for ResumeRank AI. Read the signed-in user's resumes, saved job descriptions and analysis reports, and save new job descriptions. Use `list_analyses` then `get_analysis` for full scorecards, keyword gaps and improvement suggestions.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [
    listResumesTool,
    listJobDescriptionsTool,
    listAnalysesTool,
    getAnalysisTool,
    createJobDescriptionTool,
  ] as unknown as Parameters<typeof defineMcp>[0]["tools"],

});
