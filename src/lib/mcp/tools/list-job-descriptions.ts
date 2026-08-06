import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_job_descriptions",
  title: "List job descriptions",
  description: "List the signed-in user's saved job descriptions, newest first.",
  inputSchema: {
    limit: z.number().int().optional().describe("Maximum jobs to return (default 20, max 100)."),
    search: z.string().optional().describe("Optional case-insensitive title or company filter."),
    includeArchived: z.boolean().optional().describe("Include archived jobs (default false)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit, search, includeArchived }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const take = Math.min(Math.max(limit ?? 20, 1), 100);
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("job_descriptions")
      .select(
        "id, title, company, location, employment_type, experience_level, required_skills, keywords, is_favorite, is_archived, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(take);

    if (!includeArchived) query = query.eq("is_archived", false);
    const term = search?.trim();
    if (term) query = query.or(`title.ilike.%${term}%,company.ilike.%${term}%`);

    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { jobs: data ?? [] },
    };
  },
});
