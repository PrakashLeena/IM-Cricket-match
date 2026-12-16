"use client";
import { useEffect, useRef, useState } from "react";
import { useSWRConfig } from "swr";
import { Send, Sparkles, Wrench } from "lucide-react";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Spinner } from "@astryxdesign/core/Spinner";
import { cn } from "@/lib/cn";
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
    <Drawer isOpen={open} onOpenChange={(o) => !o && onClose()} label="Gemini assistant" width={440} padding={0} experimental={{ isFullWidthOnMobile: true }}>
      <div className="flex h-full flex-col">
        <div className="px-4 pt-3">
        <DrawerHeader
          title={<span className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-purple-vivid" /> Gemini assistant</span>}
          subtitle="Uses the same tools as the MCP server"
          onOpenChange={(o) => !o && onClose()}
          hasDivider
        />
        </div>
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
          {!msgs.length && (
            <div className="flex flex-col gap-3">
              <Text color="secondary">Ask in plain language. Destructive actions ask for confirmation first.</Text>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <Button key={s} label={s} size="sm" variant="secondary" onClick={() => send(s)} />
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div
              key={i}
              className={cn(
                "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm animate-fade-up",
                m.role === "user" ? "ml-auto rounded-br-md bg-accent-bg text-on-accent" : "rounded-bl-md bg-muted text-primary"
              )}
            >
              <p className="whitespace-pre-wrap">{m.text}</p>
              {m.actions?.map((a, k) => (
                <span key={k} className={cn("mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold", a.ok ? "text-success" : "text-error")}>
                  <Wrench className="h-3 w-3" /> {a.tool} {a.ok ? "✓" : `✗ ${a.error}`}
                </span>
              ))}
            </div>
          ))}
          {busy && <Spinner size="md" label="Thinking…" />}
          <div ref={end} />
        </div>
        <form
          className="flex items-end gap-2 border-t border-border p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <span className="flex-1">
            <TextInput label="Message" isLabelHidden placeholder="e.g. Kasun hit a six" value={input} onChange={setInput} enterKeyHint="send" />
          </span>
          <IconButton type="submit" label="Send" variant="primary" icon={<Icon icon={Send} />} isDisabled={busy || !input.trim()} />
        </form>
      </div>
    </Drawer>
  );
}
