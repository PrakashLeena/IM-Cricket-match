"use client";
import { useEffect, useRef, useState } from "react";
import { useSWRConfig } from "swr";
import { Loader2, Send, Sparkles, Wrench, X } from "lucide-react";
import { Drawer } from "@astryxdesign/core/Drawer";
import { cn } from "@/lib/cn";
import { Input } from "@/components/ui/stitch";
import { useAdmin } from "./AdminGate";

interface Msg {
  role: "user" | "model";
  text: string;
  actions?: { tool: string; ok: boolean; error?: string }[];
}

const SUGGESTIONS = ["Show the live scorecard", "Approve all pending teams", "Schedule Team A vs Team B on 20 Dec at 9:30am", "Record a FOUR"];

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
      if (r.actions?.length) mutate(() => true); // refresh every live view
    } catch (e) {
      setMsgs((m) => [...m, { role: "model", text: `⚠️ ${(e as Error).message}` }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer isOpen={open} onOpenChange={(o) => !o && onClose()} label="Gemini assistant" width={440} padding={0} experimental={{ isFullWidthOnMobile: true }}>
      <div className="flex h-full flex-col bg-surface">
        <div className="flex items-center gap-2 bg-gradient-to-r from-royal-blue to-sky-blue px-4 py-3 text-white">
          <Sparkles className="h-5 w-5 text-tournament-gold" />
          <div className="min-w-0 flex-1">
            <p className="font-headline text-headline-md leading-tight text-white">Gemini Assistant</p>
            <p className="text-body-sm text-primary-border">Uses the same tools as the MCP server</p>
          </div>
          <button type="button" aria-label="Close assistant" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-navy-footer">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
          {!msgs.length && (
            <div className="flex flex-col gap-3">
              <p className="text-body-md text-muted">Ask in plain language. Destructive actions ask for confirmation first.</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-outline-strong bg-card px-3 py-1.5 text-label-lg font-semibold text-royal-blue transition-colors hover:bg-primary-tint">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div
              key={i}
              className={cn(
                "max-w-[88%] animate-surface-enter rounded-xl px-3.5 py-2.5 text-body-md",
                m.role === "user" ? "ml-auto rounded-br-sm bg-royal-blue text-white" : "rounded-bl-sm border border-outline bg-card text-ink"
              )}
            >
              <p className={cn("whitespace-pre-wrap", m.role === "user" ? "text-white" : "text-ink")}>{m.text}</p>
              {m.actions?.map((a, k) => (
                <span key={k} className={cn("mt-1.5 flex items-center gap-1.5 text-label-sm font-semibold", a.ok ? "text-turf-text" : "text-danger")}>
                  <Wrench className="h-3 w-3" /> {a.tool} {a.ok ? "✓" : `✗ ${a.error}`}
                </span>
              ))}
            </div>
          ))}
          {busy && (
            <span className="flex items-center gap-2 text-body-sm text-muted">
              <Loader2 className="h-4 w-4 animate-spin text-royal-blue" /> Thinking…
            </span>
          )}
          <div ref={end} />
        </div>
        <form
          className="flex items-center gap-2 border-t border-outline bg-card p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <Input aria-label="Message" placeholder="e.g. Kasun hit a six" value={input} onChange={(e) => setInput(e.target.value)} enterKeyHint="send" />
          <button type="submit" aria-label="Send" disabled={busy || !input.trim()} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-royal-blue text-white transition-colors hover:bg-sky-blue disabled:opacity-50">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </Drawer>
  );
}
