/**
 * WhatsApp Cloud API webhook — authorised admins update live scores by WhatsApp.
 *
 * GET  : Meta webhook verification (hub.mode / hub.verify_token / hub.challenge).
 * POST : incoming messages. The request is answered 200 at once and the message is
 *        processed with `after()`, because Meta retries any webhook that is slow to answer.
 *
 * Env: WHATSAPP_VERIFY_TOKEN, WHATSAPP_APP_SECRET, WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID,
 *      WHATSAPP_ADMIN_NUMBERS (comma-separated, international format, e.g. 94771234567),
 *      GEMINI_API_KEY, GEMINI_MODEL.
 */
import { after } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { runAssistant } from "@/lib/assistant";

export const maxDuration = 60;

const GRAPH = "https://graph.facebook.com/v21.0";

/** Tools that are too destructive for a one-shot chat channel without a confirmation step. */
const BLOCKED_TOOLS = ["delete_team"];

const WHATSAPP_RULES = `You are replying on WhatsApp to a tournament organiser.
Each message is handled on its own: you cannot see earlier messages, so never ask for confirmation — if a request is ambiguous (e.g. which match), do nothing and ask a short question instead.
Teams cannot be deleted over WhatsApp; tell the admin to use the Admin Panel for that.
After a change, reply in ONE short plain-text line starting with "✅", e.g. "✅ Updated: Batch 23 - 52/2 (6.3 ov)". On failure start with "⚠️". No markdown tables.`;

const digits = (s: string) => s.replace(/\D/g, "");

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function adminNumbers() {
  return new Set(
    (process.env.WHATSAPP_ADMIN_NUMBERS ?? "")
      .split(",")
      .map(digits)
      .filter(Boolean),
  );
}

/** Meta signs every POST with HMAC-SHA256 of the raw body using the App Secret. */
/**
 * Checked only when WHATSAPP_APP_SECRET is set. Without it, anyone who knows this URL
 * and an admin's number could fake messages, so set it once the webhook works.
 */
function validSignature(raw: string, header: string | null) {
  const secret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (!secret) {
    console.warn("[whatsapp] WHATSAPP_APP_SECRET not set: signature check skipped");
    return true;
  }
  if (!header?.startsWith("sha256=")) return false;
  const expected =
    "sha256=" + createHmac("sha256", secret).update(raw).digest("hex");
  return safeEqual(header, expected);
}

/** Meta can deliver the same message more than once; skip repeats (best effort per instance). */
const seen = new Map<string, number>();
function firstTime(id: string) {
  const now = Date.now();
  for (const [k, t] of seen) if (now - t > 10 * 60_000) seen.delete(k);
  if (seen.has(id)) return false;
  seen.set(id, now);
  return true;
}

async function sendWhatsApp(to: string, body: string) {
  const id = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const token = process.env.WHATSAPP_TOKEN;
  if (!id || !token) {
    console.error(
      "[whatsapp] WHATSAPP_PHONE_NUMBER_ID / WHATSAPP_TOKEN not set; reply not sent",
    );
    return;
  }
  const t0 = Date.now();
  console.log(`[whatsapp] sending reply to ${to}`);
  try {
    const res = await fetch(`${GRAPH}/${id}/messages`, {
      signal: AbortSignal.timeout(15_000),
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { preview_url: false, body: body.slice(0, 4000) },
      }),
    });
    if (res.ok) console.log(`[whatsapp] reply sent in ${Date.now() - t0}ms`);
    else
      console.error(
        `[whatsapp] send failed in ${Date.now() - t0}ms`,
        res.status,
        await res.text().catch(() => ""),
      );
  } catch (err) {
    console.error(`[whatsapp] send failed after ${Date.now() - t0}ms`, err instanceof Error ? err.message : err);
  }
}

type IncomingMessage = {
  from?: string;
  id?: string;
  type?: string;
  text?: { body?: string };
};

/** Pull the messages out of Meta's entry[].changes[].value envelope (status updates have none). */
function extractMessages(payload: unknown): IncomingMessage[] {
  const out: IncomingMessage[] = [];
  const entries =
    (
      payload as {
        entry?: { changes?: { value?: { messages?: IncomingMessage[] } }[] }[];
      }
    )?.entry ?? [];
  for (const e of entries)
    for (const c of e.changes ?? []) out.push(...(c.value?.messages ?? []));
  return out;
}

async function handle(msg: IncomingMessage) {
  const from = digits(msg.from ?? "");
  if (!from) return;
  const admins = adminNumbers();
  const authorized = admins.has(from);
  console.log(`[whatsapp] message from ${from} | authorized=${authorized} | admins=[${[...admins].join(", ")}]`);
  if (!authorized) {
    await sendWhatsApp(
      from,
      "Unauthorized. This number is not an IM MATCH admin.",
    );
    return;
  }
  const text = msg.type === "text" ? msg.text?.body?.trim() : undefined;
  if (!text) {
    await sendWhatsApp(
      from,
      'Please send a text message, e.g. "Match 3: 4, 1, W, wd".',
    );
    return;
  }
  try {
    const { reply } = await runAssistant(
      [{ role: "user", parts: [{ text: text.slice(0, 2000) }] }],
      {
        extraSystem: WHATSAPP_RULES,
        excludeTools: BLOCKED_TOOLS,
        maxSteps: 5,
      },
    );
    await sendWhatsApp(from, reply);
  } catch (err) {
    console.error("[whatsapp] assistant failed", err);
    await sendWhatsApp(
      from,
      `⚠️ Could not update: ${err instanceof Error ? err.message : "unexpected error"}`,
    );
  }
}

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const mode = p.get("hub.mode");
  const token = p.get("hub.verify_token") ?? "";
  const challenge = p.get("hub.challenge") ?? "";
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;
  if (mode === "subscribe" && expected && safeEqual(token, expected)) {
    return new Response(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-hub-signature-256"))) {
    // Answer 200 so Meta doesn't retry, but do nothing with the message.
    console.error("[whatsapp] invalid x-hub-signature-256: WHATSAPP_APP_SECRET doesn't match the Meta app's App secret; message ignored");
    return new Response("OK", { status: 200 });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response("OK", { status: 200 });
  }
  // Status updates (sent/delivered/read) carry no messages: acknowledge and stop.
  const messages = extractMessages(payload).filter(
    (m) => !m.id || firstTime(m.id),
  );
  if (messages.length) {
    after(async () => {
      for (const m of messages) await handle(m);
    });
  }
  return new Response("OK", { status: 200 });
}
