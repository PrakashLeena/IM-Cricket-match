import { Badge } from "@astryxdesign/core/Badge";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import type { MatchStatus } from "@/lib/site";
import { cn } from "@/lib/cn";

const MAP: Record<MatchStatus, { label: string; variant: "error" | "warning" | "info" | "success" | "neutral" }> = {
  live: { label: "Live", variant: "error" },
  innings_break: { label: "Innings break", variant: "warning" },
  scheduled: { label: "Upcoming", variant: "info" },
  completed: { label: "Result", variant: "success" },
  abandoned: { label: "Abandoned", variant: "neutral" },
};

export function StatusBadge({ status }: { status: MatchStatus }) {
  const s = MAP[status];
  return (
    <Badge
      variant={s.variant}
      label={
        status === "live" ? (
          <span className="inline-flex items-center gap-1.5">
            <StatusDot variant="error" label="Live" isPulsing />
            {s.label}
          </span>
        ) : (
          s.label
        )
      }
    />
  );
}

/** A single delivery: dot, runs, boundary, extra or wicket. */
export function BallChip({ v, size = "md" }: { v: string; size?: "sm" | "md" }) {
  const isW = v.includes("W");
  const isSix = /^6$|nb6/.test(v);
  const isFour = /^4$|nb4/.test(v);
  const isExtra = /wd|nb|lb|b$/.test(v) && !isW;
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-bold tabular-nums transition-transform duration-200 hover:scale-110",
        size === "sm" ? "h-6 min-w-6 px-1 text-[10px]" : "h-9 min-w-9 px-1.5 text-xs",
        isW
          ? "bg-ball text-white shadow-[0_0_12px_rgb(225_29_72/0.45)]"
          : isSix
            ? "bg-purple-600 text-white shadow-[0_0_12px_rgb(147_51_234/0.35)]"
            : isFour
              ? "bg-accent-bg text-on-accent"
              : isExtra
                ? "bg-warning-muted text-on-warning-muted"
                : "bg-muted text-primary ring-1 ring-border"
      )}
    >
      {v === "0" ? "•" : v}
    </span>
  );
}
