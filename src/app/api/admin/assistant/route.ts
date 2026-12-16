/**
 * Admin AI Assistant — Gemini with function calling over the same tools as the MCP server.
 * Body: { messages: [{ role: "user" | "model", text: string }] }
 */
import { z } from "zod";
import { HttpError, json, route } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { runTool, tools } from "@/lib/tools";
import { site } from "@/lib/site";

const body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "model"]), text: z.string().max(4000) })).min(1).max(40),
});

type Part = { text?: string; functionCall?: { name: string; args?: Record<string, unknown> }; functionResponse?: unknown; [k: string]: unknown };
type Content = { role: "user" | "model"; parts: Part[] };

const declarations = tools.map((t) => {
  const schema = z.toJSONSchema(t.schema, { io: "input" }) as Record<string, unknown>;
  delete schema.$schema;
  return { name: t.name, description: t.description, parametersJsonSchema: schema };
});

const SYSTEM = `You are the admin assistant for "${site.name}", a cricket tournament.
You manage teams, fixtures and live scores ONLY through the provided tools — never invent data.
Today is ${new Date().toDateString()}; timezone ${process.env.TOURNAMENT_TZ || "Asia/Colombo"} — include the offset in ISO dates.
Before scoring, call get_match_scorecard to learn player names and who is at the crease.
Interpret cricket shorthand: "4" = four runs, "W" = wicket (bowled unless stated), "wd" = wide, "nb" = no-ball, "lb" = leg bye.
For several balls, call update_live_score once per ball in order.
ALWAYS ask the admin to confirm before delete_team or before rejecting a team.
Reply briefly with the resulting score or what changed.`;

async function gemini(contents: Content[]) {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents,
      tools: [{ functionDeclarations: declarations }],
      generationConfig: { temperature: 0.2 },
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new HttpError(502, `Gemini error: ${data?.error?.message ?? res.statusText}`);
  const content = data?.candidates?.[0]?.content as Content | undefined;
  if (!content?.parts) throw new HttpError(502, "Gemini returned no content");
  return content;
}

export const POST = route(async (req: Request) => {
  await requireAdmin(req);
  if (!process.env.GEMINI_API_KEY) throw new HttpError(503, "GEMINI_API_KEY is not configured");
  const { messages } = body.parse(await req.json());

  const contents: Content[] = messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] }));
  const actions: { tool: string; args: unknown; ok: boolean; error?: string }[] = [];

  for (let step = 0; step < 12; step++) {
    const reply = await gemini(contents);
    contents.push({ role: "model", parts: reply.parts }); // keep parts verbatim (thought signatures)
    const calls = reply.parts.filter((p) => p.functionCall);
    if (!calls.length) {
      const text = reply.parts.map((p) => p.text ?? "").join("").trim();
      return json({ reply: text || "Done.", actions });
    }
    const responses: Part[] = [];
    for (const p of calls) {
      const { name, args } = p.functionCall!;
      try {
        const result = await runTool(name, args);
        actions.push({ tool: name, args, ok: true });
        responses.push({ functionResponse: { name, response: { result } } });
      } catch (err) {
        const message = err instanceof Error ? err.message : "failed";
        actions.push({ tool: name, args, ok: false, error: message });
        responses.push({ functionResponse: { name, response: { error: message } } });
      }
    }
    contents.push({ role: "user", parts: responses });
  }
  return json({ reply: "I stopped after too many steps. Please check the scorecard.", actions });
});
