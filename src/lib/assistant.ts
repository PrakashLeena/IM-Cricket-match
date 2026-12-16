/**
 * Shared Gemini function-calling loop over the same tools as the MCP server.
 * Used by the admin panel assistant (/api/admin/assistant) and the WhatsApp webhook.
 */
import { z } from "zod";
import { HttpError } from "@/lib/http";
import { runTool, tools } from "@/lib/tools";
import { site } from "@/lib/site";

export type Part = { text?: string; functionCall?: { name: string; args?: Record<string, unknown> }; functionResponse?: unknown; [k: string]: unknown };
export type Content = { role: "user" | "model"; parts: Part[] };
export type Action = { tool: string; args: unknown; ok: boolean; error?: string };

const declarationsFor = (exclude: string[]) =>
  tools
    .filter((t) => !exclude.includes(t.name))
    .map((t) => {
      const schema = z.toJSONSchema(t.schema, { io: "input" }) as Record<string, unknown>;
      delete schema.$schema;
      return { name: t.name, description: t.description, parametersJsonSchema: schema };
    });

const baseSystem = () => `You are the admin assistant for "${site.name}", a cricket tournament.
You manage teams, fixtures and live scores ONLY through the provided tools — never invent data.
Today is ${new Date().toDateString()}; timezone ${process.env.TOURNAMENT_TZ || "Asia/Colombo"} — include the offset in ISO dates.
Before scoring, call get_match_scorecard to learn player names and who is at the crease.
Interpret cricket shorthand: "4" = four runs, "W" = wicket (bowled unless stated), "wd" = wide, "nb" = no-ball, "lb" = leg bye.
For several balls, call update_live_score once per ball in order.`;

export interface AssistantOptions {
  /** Extra instructions appended to the system prompt. */
  extraSystem?: string;
  /** Tool names the model may not call on this channel. */
  excludeTools?: string[];
  maxSteps?: number;
}

async function gemini(contents: Content[], system: string, declarations: ReturnType<typeof declarationsFor>) {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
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

export async function runAssistant(contents: Content[], opts: AssistantOptions = {}) {
  if (!process.env.GEMINI_API_KEY) throw new HttpError(503, "GEMINI_API_KEY is not configured");
  const exclude = opts.excludeTools ?? [];
  const declarations = declarationsFor(exclude);
  const system = opts.extraSystem ? `${baseSystem()}\n${opts.extraSystem}` : baseSystem();
  const actions: Action[] = [];

  for (let step = 0; step < (opts.maxSteps ?? 12); step++) {
    const reply = await gemini(contents, system, declarations);
    contents.push({ role: "model", parts: reply.parts }); // keep parts verbatim (thought signatures)
    const calls = reply.parts.filter((p) => p.functionCall);
    if (!calls.length) {
      const text = reply.parts.map((p) => p.text ?? "").join("").trim();
      return { reply: text || "Done.", actions };
    }
    const responses: Part[] = [];
    for (const p of calls) {
      const { name, args } = p.functionCall!;
      try {
        if (exclude.includes(name)) throw new Error(`${name} is not available on this channel`);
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
  return { reply: "I stopped after too many steps. Please check the scorecard.", actions };
}
