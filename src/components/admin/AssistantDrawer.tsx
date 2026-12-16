"use client";
import { useEffect, useRef, useState } from "react";
import { useSWRConfig } from "swr";
import { Loader2, Send, Sparkles, Wrench, X } from "lucide-react";
import { cn } from "@/lib/client";
import { useAdmin } from "./AdminGate";

interface Msg {
  role: "user" | "model";
  text: string;
  actions?: { tool: string; ok: boolean; error?: string }[];
}

const SUGGESTIONS = ["Show the live scorecard", "Approve all pending teams", "Schedule Team A vs Team B tomorrow 9:30am", "Record a FOUR"];

export function AssistantDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { call } = useAdmin();
  const { mutate } = useSWRConfig();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => end.current?.scrollIntoView({ behavior: "smooth" }), [msgs, busy]);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    const next: Msg[] = [...msgs, { role: "user", text: text.trim() }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    try {
      const r = await call<{ reply: string; actions: Msg["actions"] }>("/api/admin/assistant", {
        method: "POST",
        body: { messages: next.slice(-20).map(({ role, text }) => ({ role, text })) },
      });
      setMsgs((m) => [...m, { role: "model", text: r.reply, actions: r.actions }]);
      if (r.actions?.length) mutate(() => true); // refresh every SWR view
    } catch (e) {
      setMsgs((m) => [...m, { role: "model", text: `⚠️ ${(e as Error).message}` }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className={cn("fixed inset-0 z-50 bg-black/40 transition", open ? "opacity-100" : "pointer-events-none opacity-0")} onClick={onClose} />
      <aside
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-line bg-surface shadow-2xl transition-transform duration-300",
          open ? "translate-x-0" : "translate-x-full"
        )}
      >
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <Sparkles className="h-5 w-5 text-violet-500" />
          <h2 className="font-bold">Gemini assistant</h2>
          <button className="ml-auto grid h-9 w-9 place-items-center rounded-lg hover:bg-surface-2" onClick={onClose} aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {!msgs.length && (
            <div className="space-y-3 text-sm text-muted">
              <p>Ask in plain language — the assistant uses the same tools as the MCP server. Destructive actions ask for confirmation.</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => send(s)} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:text-fg">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={cn("max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm", m.role === "user" ? "ml-auto bg-pitch-600 text-white" : "bg-surface-2")}>
              <p className="whitespace-pre-wrap">{m.text}</p>
              {m.actions?.map((a, k) => (
                <div key={k} className={cn("mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold", a.ok ? "text-pitch-600 dark:text-pitch-400" : "text-red-500")}>
                  <Wrench className="h-3 w-3" /> {a.tool} {a.ok ? "✓" : `✗ ${a.error}`}
                </div>
              ))}
            </div>
          ))}
          {busy && <Loader2 className="h-5 w-5 animate-spin text-muted" />}
          <div ref={end} />
        </div>
        <form
          className="flex gap-2 border-t border-line p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input className="input" placeholder="e.g. Kasun hit a six" value={input} onChange={(e) => setInput(e.target.value)} />
          <button className="btn-primary px-3" disabled={busy || !input.trim()} aria-label="Send">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </aside>
    </>
  );
}
