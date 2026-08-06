import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "create_job_description",
  title: "Save a job description",
  description:
    "Save a new job description for the signed-in user so it can be used for a resume analysis.",
  inputSchema: {
    title: z.string().describe("Job title."),
    company: z.string().optional().describe("Hiring company."),
    description: z.string().describe("Full job description text."),
    location: z.string().optional().describe("Job location."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async ({ title, company, description, location }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    if (!cleanTitle || cleanDescription.length < 50) {
      return {
        content: [
          {
            type: "text",
            text: "A title is required and the description must be at least 50 characters.",
          },
        ],
        isError: true,
      };
    }

    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("job_descriptions")
      .insert({
        user_id: ctx.getUserId(),
        title: cleanTitle.slice(0, 200),
        company: (company ?? "").trim().slice(0, 200),
        description: cleanDescription.slice(0, 40000),
        location: (location ?? "").trim().slice(0, 200) || null,
      })
      .select("id, title, company, location, created_at")
      .single();

    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    return {
      content: [{ type: "text", text: JSON.stringify(data) }],
      structuredContent: { job: data },
    };
  },
});
