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

/** Hard limits so a webhook can always answer inside Vercel's 60 s function limit. */
const HTTP_TIMEOUT_MS = 15_000;
const TOOL_TIMEOUT_MS = 15_000;
const MAX_STEPS = 5;
const TOTAL_BUDGET_MS = 45_000;

const ms = (t0: number) => `${Date.now() - t0}ms`;

function withTimeout<T>(p: Promise<T>, timeout: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    p.finally(() => clearTimeout(timer)),
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${timeout / 1000}s`)), timeout);
    }),
  ]);
}

/**
 * Gemini 3 models (e.g. gemini-3.5-flash-lite) are tuned for temperature 1.0 — lower values can make
 * them loop on function calls — and take `thinkingLevel` instead of `thinkingBudget`.
 * Flash / Flash-Lite support "minimal" (fastest); Pro only goes down to "low".
 * Their thought signatures must be sent back, which the loop does by keeping model parts verbatim.
 */
function generationConfig(model: string) {
  const m = model.toLowerCase();
  if (/^gemini-3/.test(m)) {
    return { thinkingConfig: { thinkingLevel: m.includes("pro") ? "low" : "minimal" } };
  }
  if (/^gemini-2\.5-flash/.test(m)) return { temperature: 0.2, thinkingConfig: { thinkingBudget: 0 } };
  return { temperature: 0.2 };
}

export interface AssistantOptions {
  /** Extra instructions appended to the system prompt. */
  extraSystem?: string;
  /** Tool names the model may not call on this channel. */
  excludeTools?: string[];
  maxSteps?: number;
}

async function gemini(contents: Content[], system: string, declarations: ReturnType<typeof declarationsFor>, step: number) {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const t0 = Date.now();
  console.log(`[assistant] gemini call ${step}/${MAX_STEPS} model=${model}`);
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents,
      tools: [{ functionDeclarations: declarations }],
      generationConfig: generationConfig(model),
    }),
    signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
  }).catch((err) => {
    const timedOut = err?.name === "TimeoutError" || err?.name === "AbortError";
    console.error(`[assistant] gemini call ${step} failed after ${ms(t0)}`, err?.message ?? err);
    throw new HttpError(504, timedOut ? "Gemini did not answer within 15s" : `Gemini request failed: ${err?.message ?? err}`);
  });
  const data = await res.json().catch(() => ({}));
  console.log(`[assistant] gemini call ${step} done in ${ms(t0)} status=${res.status}`);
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
  const started = Date.now();
  const maxSteps = Math.min(opts.maxSteps ?? MAX_STEPS, MAX_STEPS);

  for (let step = 1; step <= maxSteps; step++) {
    if (Date.now() - started > TOTAL_BUDGET_MS) {
      console.warn(`[assistant] time budget used up after ${ms(started)}`);
      break;
    }
    const reply = await gemini(contents, system, declarations, step);
    contents.push({ role: "model", parts: reply.parts }); // keep parts verbatim (thought signatures)
    const calls = reply.parts.filter((p) => p.functionCall);
    if (!calls.length) {
      const text = reply.parts.map((p) => p.text ?? "").join("").trim();
      console.log(`[assistant] finished in ${ms(started)} after ${step} call(s), ${actions.length} tool call(s)`);
      return { reply: text || "Done.", actions };
    }
    const responses: Part[] = [];
    for (const p of calls) {
      const { name, args } = p.functionCall!;
      try {
        if (exclude.includes(name)) throw new Error(`${name} is not available on this channel`);
        const t0 = Date.now();
        console.log(`[assistant] tool ${name} start`);
        const result = await withTimeout(runTool(name, args), TOOL_TIMEOUT_MS, `Tool ${name}`).catch((err) => {
          console.error(`[assistant] tool ${name} failed after ${ms(t0)}: ${err instanceof Error ? err.message : err}`);
          throw err;
        });
        console.log(`[assistant] tool ${name} ok in ${ms(t0)}`);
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
  const done = actions.filter((a) => a.ok).map((a) => a.tool);
  console.warn(`[assistant] stopped after ${maxSteps} calls / ${ms(started)}; tools ok: ${done.join(", ") || "none"}`);
  return {
    reply: done.length
      ? `⚠️ Partly done (${done.length} update${done.length > 1 ? "s" : ""}) — please check the scorecard.`
      : "⚠️ I couldn't finish that. Please try a shorter, more specific message.",
    actions,
  };
}
