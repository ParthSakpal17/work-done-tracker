import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_analyses",
  title: "List resume analyses",
  description:
    "List the signed-in user's resume-vs-job analyses with their headline scores, newest first.",
  inputSchema: {
    limit: z
      .number()
      .int()
      .optional()
      .describe("Maximum analyses to return (default 20, max 100)."),
    favoritesOnly: z.boolean().optional().describe("Only return favorited analyses."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit, favoritesOnly }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const take = Math.min(Math.max(limit ?? 20, 1), 100);
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("analyses")
      .select(
        "id, resume_name, job_title, ats_score, keyword_score, skills_score, experience_score, is_favorite, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(take);

    if (favoritesOnly) query = query.eq("is_favorite", true);

    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { analyses: data ?? [] },
    };
  },
});
