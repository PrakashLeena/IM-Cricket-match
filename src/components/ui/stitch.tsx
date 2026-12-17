/**
 * IM MATCH 2026 Broadcast UI primitives (ported from the Stitch export in /new UI).
 * Light surfaces, royal-blue identity, gold active states, turf-green live signals.
 */
import Link from "next/link";
import { forwardRef } from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import type { MatchStatus } from "@/lib/site";

/* ---------------------------------------------------------------- layout */

export function Card({ className, children, as: Tag = "section", ...rest }: React.HTMLAttributes<HTMLElement> & { as?: "section" | "article" | "div" }) {
  return (
    <Tag className={cn("rounded-xl border border-outline bg-card shadow-[0_1px_2px_rgba(11,44,107,0.05)]", className)} {...rest}>
      {children}
    </Tag>
  );
}

export function PageTitle({ title, subtitle, eyebrow, actions }: { title: string; subtitle?: React.ReactNode; eyebrow?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex animate-surface-enter flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1 border-l-4 border-tournament-gold pl-3">
        {eyebrow && <div className="flex flex-wrap items-center gap-2">{eyebrow}</div>}
        <h1 className="font-headline text-display-sm text-royal-blue md:text-display-lg">{title}</h1>
        {subtitle && <p className="text-body-md text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionHeading({ children, icon, action, className }: { children: React.ReactNode; icon?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-2", className)}>
      <h2 className="flex items-center gap-2 font-headline text-headline-md text-royal-blue">
        {icon}
        {children}
      </h2>
      {action}
    </div>
  );
}

/* ---------------------------------------------------------------- pills */

type PillTone = "live" | "gold" | "blue" | "neutral" | "danger";
const PILL: Record<PillTone, string> = {
  live: "bg-turf-tint text-turf-text",
  gold: "bg-gold-tint text-on-gold",
  blue: "bg-primary-tint text-royal-blue",
  neutral: "bg-subtle text-muted",
  danger: "bg-danger-tint text-danger",
};

export function Pill({ tone = "neutral", children, dot, className }: { tone?: PillTone; children: React.ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-label-sm font-semibold uppercase", PILL[tone], className)}>
      {dot && <span className="h-2 w-2 animate-live-dot rounded-full bg-turf-green" />}
      {children}
    </span>
  );
}

const STATUS: Record<MatchStatus, { tone: PillTone; label: string }> = {
  live: { tone: "live", label: "Live" },
  innings_break: { tone: "gold", label: "Innings break" },
  scheduled: { tone: "gold", label: "Upcoming" },
  completed: { tone: "blue", label: "Result" },
  abandoned: { tone: "neutral", label: "Abandoned" },
};

export function StatusPill({ status, suffix }: { status: MatchStatus; suffix?: string }) {
  const s = STATUS[status];
  return (
    <Pill tone={s.tone} dot={status === "live"}>
      {s.label}
      {suffix ? ` • ${suffix}` : ""}
    </Pill>
  );
}

/* ---------------------------------------------------------------- buttons */

type Variant = "primary" | "secondary" | "ghost" | "danger" | "gold" | "tint";
const BTN: Record<Variant, string> = {
  primary: "bg-royal-blue text-white hover:bg-sky-blue",
  secondary: "border border-outline-strong bg-card text-royal-blue hover:bg-primary-tint",
  ghost: "text-royal-blue hover:bg-primary-tint",
  danger: "bg-danger text-white hover:opacity-90",
  gold: "bg-tournament-gold text-on-gold hover:bg-bright-gold",
  tint: "bg-primary-tint text-royal-blue hover:bg-primary-border",
};
const SIZE = { sm: "px-3 py-1.5 text-label-sm", md: "px-4 py-2.5 text-label-lg", lg: "px-5 py-3 text-title-md" };

type BtnProps = {
  variant?: Variant;
  size?: keyof typeof SIZE;
  icon?: React.ReactNode;
  loading?: boolean;
  block?: boolean;
  href?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({ variant = "primary", size = "md", icon, loading, block, href, className, children, disabled, type = "button", ...rest }: BtnProps) {
  const cls = cn(
    "inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors duration-[120ms] ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
    BTN[variant],
    SIZE[size],
    block && "w-full",
    className
  );
  const content = (
    <>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cls}>
        {content}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  );
}

/* ---------------------------------------------------------------- form fields */

const control =
  "w-full rounded-lg border border-outline-strong bg-card px-3 py-2.5 text-body-md text-ink placeholder:text-muted/70 transition-colors focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-primary-border disabled:bg-subtle disabled:text-muted";

export function Field({ label, required, hint, error, children, className }: { label: string; required?: boolean; hint?: React.ReactNode; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1", className)}>
      <span className="text-label-lg font-semibold text-ink">
        {label} {required && <span className="text-danger">• Required</span>}
      </span>
      {children}
      {error ? <span className="text-body-sm text-danger">{error}</span> : hint ? <span className="text-body-sm text-muted">{hint}</span> : null}
    </label>
  );
}

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cn(control, className)} {...rest} />;
});

export function Select({ className, options, placeholder, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string; disabled?: boolean }[]; placeholder?: string }) {
  return (
    <select className={cn(control, "appearance-auto pr-8", className)} {...rest}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value} disabled={o.disabled}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/* ---------------------------------------------------------------- tabs */

/** Segmented filter (Team Clashes / admin filters). */
export function Segmented<T extends string>({ value, onChange, items, label, className }: { value: T; onChange: (v: T) => void; items: { value: T; label: string; icon?: React.ReactNode }[]; label: string; className?: string }) {
  return (
    <div role="tablist" aria-label={label} className={cn("inline-flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-outline bg-subtle p-1 no-scrollbar", className)}>
      {items.map((it) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(it.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-sm px-4 py-1.5 text-label-lg font-semibold transition-colors duration-[120ms]",
              active ? "bg-royal-blue text-white" : "text-muted hover:text-royal-blue"
            )}
          >
            {it.icon}
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

/** Underline tabs (scorecard sections). */
export function UnderlineTabs<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: { value: T; label: React.ReactNode }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="sticky top-14 z-20 flex items-center justify-around gap-2 overflow-x-auto border-b border-outline bg-card px-3 no-scrollbar md:static md:justify-start md:gap-6 md:px-6">
      {items.map((it) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(it.value)}
            className={cn(
              "whitespace-nowrap border-b-2 py-2.5 text-label-lg md:py-3.5 font-semibold transition-colors duration-[120ms]",
              active ? "border-royal-blue text-royal-blue" : "border-transparent text-muted hover:text-royal-blue"
            )}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- feedback */

export function Alert({ kind = "error", children }: { kind?: "error" | "success" | "info"; children: React.ReactNode }) {
  const map = {
    error: { cls: "border-danger bg-danger-tint text-danger", Icon: AlertTriangle },
    success: { cls: "border-turf-green bg-turf-tint text-turf-text", Icon: CheckCircle2 },
    info: { cls: "border-primary-border bg-primary-tint text-royal-blue", Icon: Info },
  }[kind];
  return (
    <div role={kind === "error" ? "alert" : "status"} className={cn("flex animate-surface-enter items-start gap-2 rounded-xl border px-4 py-3 text-body-md", map.cls)}>
      <map.Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function Spinner({ className, label = "Loading" }: { className?: string; label?: string }) {
  return (
    <span role="status" aria-label={label} className={cn("inline-grid place-items-center", className)}>
      <Loader2 className="h-6 w-6 animate-spin text-royal-blue" />
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <span className={cn("block animate-pulse rounded-lg bg-subtle", className)} />;
}

export function CardSkeleton() {
  return (
    <Card className="flex flex-col gap-3 p-6">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-8" />
      <Skeleton className="h-8" />
    </Card>
  );
}

export function EmptyState({ icon: Icon, title, text, children }: { icon: React.ComponentType<{ className?: string }>; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <Card className="flex animate-surface-enter flex-col items-center px-6 py-12 text-center">
      <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-primary-tint text-royal-blue">
        <Icon className="h-6 w-6" />
      </span>
      <h3 className="text-title-lg font-semibold text-ink">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-body-md text-muted">{text}</p>}
      {children && <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>}
    </Card>
  );
}

/* ---------------------------------------------------------------- cricket bits */

export function initials(name: string, short?: string) {
  if (short) return short.toUpperCase();
  const parts = name.trim().split(/\s+/);
  return (parts.length === 1 ? parts[0].slice(0, 3) : parts.map((p) => p[0]).join("").slice(0, 3)).toUpperCase();
}

/** Circular team badge: royal for the batting/home side, navy + gold for the other. */
export function TeamBadge({ name, short, alt, size = "md" }: { name: string; short?: string; alt?: boolean; size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-headline",
        size === "md" ? "h-12 w-12 text-headline-md" : "h-9 w-9 text-title-md",
        alt ? "bg-navy-footer text-tournament-gold" : "bg-royal-blue text-white"
      )}
    >
      {initials(name, short)}
    </span>
  );
}

/** One delivery chip: dot, runs, four (turf), six (gold), extra, wicket (danger). */
export function BallChip({ v, size = "md" }: { v: string; size?: "sm" | "md" }) {
  const isW = v.includes("W");
  const isSix = /^6$|nb6/.test(v);
  const isFour = /^4$|nb4/.test(v);
  const isExtra = /wd|nb|lb|b$/.test(v) && !isW;
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-mono font-medium nums",
        size === "sm" ? "h-6 min-w-6 px-1 text-[11px]" : "h-7 min-w-7 px-1.5 text-label-lg",
        isW
          ? "bg-danger text-white"
          : isSix
            ? "bg-tournament-gold text-on-gold"
            : isFour
              ? "bg-turf-green text-white"
              : isExtra
                ? "border border-primary-border bg-primary-tint text-royal-blue"
                : "border border-outline bg-card text-ink"
      )}
    >
      {v === "0" ? "•" : v}
    </span>
  );
}
