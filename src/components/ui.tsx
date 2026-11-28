import Link from "next/link";
import clsx from "clsx";
import { ArrowUpRight } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { SpotArt, artFor, type ArtName } from "./illustrations";

export { clsx as cn };

type Variant = "primary" | "secondary" | "ghost" | "danger" | "acid";
const variantClass: Record<Variant, string> = {
  primary: "bg-brand-600 text-white shadow-sm hover:bg-brand-700",
  acid: "bg-white text-ink border border-ink hover:bg-[var(--n-100)]",
  secondary: "bg-white text-ink border border-[var(--n-300)] shadow-xs hover:border-[var(--n-600)]",
  ghost: "text-[var(--n-700)] hover:bg-black/5 hover:text-ink",
  danger: "bg-white text-red-700 border border-red-300 hover:bg-red-50",
};
const sizeClass = { sm: "h-8 px-3 text-[13px]", md: "h-10 px-4 text-sm" };

/** Every button squashes on press and springs back (squash & stretch). */
export function buttonClass(variant: Variant = "primary", size: "sm" | "md" = "md", extra?: string) {
  return clsx(
    "squash inline-flex items-center justify-center gap-1.5 rounded-full font-bold tracking-tight disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
    variantClass[variant],
    sizeClass[size],
    extra,
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: "sm" | "md" }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function LinkButton({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: "sm" | "md" }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={clsx("rounded-[var(--radius-bento)] border border-line bg-white shadow-card", className)} {...props} />;
}

export function CardHeader({ title, action, subtitle }: { title: ReactNode; action?: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[var(--n-100)] px-5 pt-4 pb-3.5">
      <div className="min-w-0">
        <h2 className="font-display text-[17px] font-bold text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] font-medium text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
  breadcrumb,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  breadcrumb?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4 md:mb-7">
      <div className="min-w-0">
        {breadcrumb && <div className="mb-2 text-[13px] font-bold tracking-wide text-muted uppercase">{breadcrumb}</div>}
        <h1 className="text-[1.7rem] leading-[1.1] font-bold text-ink md:truncate md:text-[2.15rem]">{title}</h1>
        {subtitle && <p className="mt-2 max-w-3xl text-[15px] font-medium text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* Pill badges: dark text on a light tint with a hairline ring. */
/* One colour family: meaning is carried by weight (outline → tint → solid) in the theme colour. Red is the one exception. */
const tones = {
  gray: "bg-white text-[var(--n-600)] ring-[var(--n-200)]",
  brand: "bg-[var(--b-50)] text-[var(--b-700)] ring-[var(--b-200)]",
  amber: "bg-[var(--n-50)] text-[var(--n-700)] ring-[var(--n-400)]",
  blue: "bg-[var(--b-100)] text-[var(--b-800)] ring-[var(--b-200)]",
  violet: "bg-[var(--b-200)] text-[var(--b-900)] ring-[var(--b-300)]",
  green: "bg-[var(--b-600)] text-white ring-[var(--b-600)]",
  red: "bg-red-50 text-red-700 ring-red-200",
};
export type Tone = keyof typeof tones;

export function Badge({ tone = "gray", className, ...props }: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={clsx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold leading-4 whitespace-nowrap ring-1 ring-inset", tones[tone], className)}
      {...props}
    />
  );
}

const avatarColors = ["bg-[var(--b-600)]", "bg-[var(--b-800)]", "bg-[var(--n-700)]", "bg-[var(--b-500)]", "bg-[var(--n-800)]"];
export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((p) => /[A-Za-z]/.test(p[0] ?? ""))
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}
export function Avatar({ name, size = 24, title }: { name?: string | null; size?: number; title?: string }) {
  if (!name)
    return (
      <span
        title={title ?? "Unassigned"}
        style={{ width: size, height: size }}
        className="inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-[var(--n-400)] bg-white"
      />
    );
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (
    <span
      title={title ?? name}
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.4) }}
      className={clsx("inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ring-2 ring-white", avatarColors[h % avatarColors.length])}
    >
      {initials(name)}
    </span>
  );
}

export function EmptyState({ title, children, action, art }: { title: string; children?: ReactNode; action?: ReactNode; art?: ArtName }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3">
        <SpotArt name={art ?? artFor(title)} />
      </div>
      <p className="font-display text-xl font-bold text-ink">{title}</p>
      {children && <p className="mt-1 max-w-md text-sm font-medium text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={clsx("block", className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs font-medium text-muted">{hint}</span>}
    </label>
  );
}

/* KPI tile: big display number, tone chip, lifts on hover when clickable. */
export function Stat({
  label,
  value,
  hint,
  href,
  tone,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  href?: string;
  tone?: "red" | "amber" | "green" | "brand";
}) {
  const dot = tone === "red" ? "bg-red-500 text-red-500" : tone === "amber" ? "bg-[var(--n-500)] text-[var(--n-500)]" : "bg-[var(--b-500)] text-[var(--b-500)]";
  const body = (
    <Card className={clsx("relative h-full overflow-hidden px-5 py-4", href && "tile-link")}>
      <div className="flex items-center gap-2">
        <span className={clsx("h-2 w-2 rounded-full", dot, tone === "red" && "live-dot")} />
        <p className="text-[13px] font-bold tracking-wide text-[var(--n-700)] uppercase">{label}</p>
      </div>
      <p
        className={clsx(
          "font-display mt-2.5 text-[2.1rem] leading-none font-bold tabular-nums",
          tone === "red" ? "text-red-700" : "text-ink",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1.5 text-[13px] font-semibold text-muted">{hint}</p>}
      {href && (
        <span className="absolute top-3.5 right-3.5 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--b-50)] text-[var(--b-700)] transition group-hover:rotate-45 group-hover:bg-[var(--b-600)] group-hover:text-white">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      )}
    </Card>
  );
  return href ? (
    <Link href={href} className="group block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}

export function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    <div className="overflow-x-auto">
      <table className={clsx("w-full text-sm [&_tbody_tr:nth-child(even)]:bg-[var(--n-50)] [&_tbody_tr:hover]:bg-[var(--n-100)]", className)} {...props} />
    </div>
  );
}
export function Th({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      className={clsx("border-b border-line bg-[var(--n-50)] px-4 py-3 text-left text-xs font-extrabold tracking-wider text-[var(--n-700)] uppercase whitespace-nowrap", className)}
      {...props}
    />
  );
}
export function Td({ className, ...props }: ComponentProps<"td">) {
  return <td className={clsx("border-b border-[var(--n-100)] px-4 py-3 align-middle font-medium text-ink", className)} {...props} />;
}

/** Circular progress in the theme colour; the arc draws in on load. */
export function ProgressRing({
  value,
  total,
  size = 44,
  stroke = 5,
  label,
  onDark = false,
}: {
  value: number;
  total: number;
  size?: number;
  stroke?: number;
  label?: ReactNode;
  onDark?: boolean;
}) {
  const pct = total > 0 ? Math.min(1, value / total) : 0;
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} title={`${value} of ${total}`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} stroke={onDark ? "rgb(255 255 255 / 0.18)" : "var(--b-100)"} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          stroke={onDark ? "white" : "var(--b-600)"}
          strokeDasharray={len}
          strokeDashoffset={len * (1 - pct)}
          className="ring-fill"
          style={{ ["--ring-len" as string]: `${len}` }}
        />
      </svg>
      <span className={clsx("font-display absolute text-[11px] font-bold tabular-nums", onDark ? "text-white" : "text-ink")} style={{ fontSize: Math.max(10, size * 0.24) }}>
        {label ?? `${Math.round(pct * 100)}%`}
      </span>
    </span>
  );
}
