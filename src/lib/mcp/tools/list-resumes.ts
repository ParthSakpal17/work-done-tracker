import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_resumes",
  title: "List resumes",
  description: "List the signed-in user's uploaded resumes, newest first.",
  inputSchema: {
    limit: z.number().int().optional().describe("Maximum resumes to return (default 20, max 100)."),
    search: z.string().optional().describe("Optional case-insensitive title or file name filter."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit, search }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const take = Math.min(Math.max(limit ?? 20, 1), 100);
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("resumes")
      .select("id, title, file_name, file_type, file_size, is_favorite, created_at")
      .order("created_at", { ascending: false })
      .limit(take);

    const term = search?.trim();
    if (term) query = query.or(`title.ilike.%${term}%,file_name.ilike.%${term}%`);

    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { resumes: data ?? [] },
    };
  },
});
