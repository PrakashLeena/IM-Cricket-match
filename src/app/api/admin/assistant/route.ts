/**
 * Admin AI Assistant — Gemini with function calling over the same tools as the MCP server.
 * Body: { messages: [{ role: "user" | "model", text: string }] }
 */
import { z } from "zod";
import { json, route } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { runAssistant, type Content } from "@/lib/assistant";

const body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "model"]), text: z.string().max(4000) })).min(1).max(40),
});

export const POST = route(async (req: Request) => {
  await requireAdmin(req);
  const { messages } = body.parse(await req.json());
  const contents: Content[] = messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] }));
  const result = await runAssistant(contents, {
    extraSystem: "ALWAYS ask the admin to confirm before delete_team or before rejecting a team.\nReply briefly with the resulting score or what changed.",
  });
  return json(result);
});
