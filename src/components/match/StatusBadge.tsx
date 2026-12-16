import type { MatchStatus } from "@/lib/site";
import { cn } from "@/lib/client";

const STYLES: Record<MatchStatus, { label: string; cls: string }> = {
  live: { label: "Live", cls: "bg-ball text-white" },
  innings_break: { label: "Innings Break", cls: "bg-amber-500 text-black" },
  scheduled: { label: "Upcoming", cls: "bg-sky-500/15 text-sky-600 dark:text-sky-300" },
  completed: { label: "Result", cls: "bg-pitch-500/15 text-pitch-700 dark:text-pitch-400" },
  abandoned: { label: "Abandoned", cls: "bg-zinc-500/15 text-muted" },
};

export function StatusBadge({ status, className }: { status: MatchStatus; className?: string }) {
  const s = STYLES[status];
  return (
    <span className={cn("chip", s.cls, className)}>
      {status === "live" && <span className="live-dot h-1.5 w-1.5 rounded-full bg-white" />}
      {s.label}
    </span>
  );
}

export function BallChip({ v, size = "md" }: { v: string; size?: "sm" | "md" }) {
  const isW = v.includes("W");
  const isSix = /^6$|nb6/.test(v);
  const isFour = /^4$|nb4/.test(v);
  const isExtra = /wd|nb|lb|b$/.test(v) && !isW;
  const label = v === "0" ? "•" : v;
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-bold tabular-nums",
        size === "sm" ? "h-6 min-w-6 px-1 text-[10px]" : "h-8 min-w-8 px-1.5 text-xs",
        isW
          ? "bg-ball text-white"
          : isSix
            ? "bg-violet-600 text-white"
            : isFour
              ? "bg-sky-600 text-white"
              : isExtra
                ? "bg-amber-400/20 text-amber-700 ring-1 ring-amber-500/40 dark:text-amber-300"
                : "bg-surface-2 text-fg ring-1 ring-line"
      )}
    >
      {label}
    </span>
  );
}
