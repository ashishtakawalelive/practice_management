import Link from "next/link";
import clsx from "clsx";
import { ArrowUpRight } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

export { clsx as cn };

type Variant = "primary" | "secondary" | "ghost" | "danger" | "acid";
const variantClass: Record<Variant, string> = {
  primary: "bg-brand-600 text-white shadow-sm hover:bg-brand-700",
  acid: "bg-white text-ink border border-ink hover:bg-[#ededeb]",
  secondary: "bg-white text-ink border border-[#cfcfcb] shadow-xs hover:border-[#55585d]",
  ghost: "text-[#3d4045] hover:bg-black/5 hover:text-ink",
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
  return <div className={clsx("rounded-2xl border border-line bg-white shadow-card", className)} {...props} />;
}

export function CardHeader({ title, action, subtitle }: { title: ReactNode; action?: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
      <div className="min-w-0">
        <h2 className="text-[16px] font-extrabold tracking-tight text-ink">{title}</h2>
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
        <h1 className="text-[1.55rem] leading-[1.15] font-extrabold tracking-[-0.025em] text-ink md:truncate md:text-[1.9rem]">{title}</h1>
        {subtitle && <p className="mt-2 max-w-3xl text-[15px] font-medium text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* Pill badges: dark text on a light tint with a hairline ring. */
/* Graphite tones: meaning is carried by weight (outline → tint → solid), not by hue. Red is the one exception. */
const tones = {
  gray: "bg-white text-[#55585d] ring-[#d3d3cf]",
  brand: "bg-[#ededeb] text-[#1e2023] ring-[#c4c5c3]",
  amber: "bg-[#f6f6f5] text-[#3d4045] ring-[#9c9e9f]",
  blue: "bg-[#e6e6e3] text-[#1e2023] ring-[#c4c5c3]",
  violet: "bg-[#c4c5c3] text-[#141517] ring-[#9c9e9f]",
  green: "bg-[#2b2d31] text-white ring-[#2b2d31]",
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

const avatarColors = ["bg-[#2b2d31]", "bg-[#3d4045]", "bg-[#55585d]", "bg-[#1e2023]", "bg-[#74777b]"];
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
        className="inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-[#9c9e9f] bg-white"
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

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 h-12 w-12 rounded-2xl border border-dashed border-[#9c9e9f] bg-[#f6f6f5]" />
      <p className="text-lg font-extrabold text-ink">{title}</p>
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
  const dot = tone === "red" ? "bg-red-500 text-red-500" : tone === "amber" ? "bg-[#74777b] text-[#74777b]" : "bg-[#2b2d31] text-[#2b2d31]";
  const body = (
    <Card className={clsx("relative h-full overflow-hidden px-5 py-4", href && "transition hover:border-ink hover:shadow-raised")}>
      <div className="flex items-center gap-2">
        <span className={clsx("h-2 w-2 rounded-full", dot, tone === "red" && "live-dot")} />
        <p className="text-[13px] font-bold tracking-wide text-[#3d4045] uppercase">{label}</p>
      </div>
      <p
        className={clsx(
          "mt-2 text-[2rem] leading-none font-extrabold tabular-nums tracking-[-0.03em]",
          tone === "red" ? "text-red-700" : "text-ink",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1.5 text-[13px] font-semibold text-muted">{hint}</p>}
      {href && (
        <span className="absolute top-3.5 right-3.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#ededeb] text-ink transition group-hover:rotate-45 group-hover:bg-ink group-hover:text-white">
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
      <table className={clsx("w-full text-sm [&_tbody_tr:nth-child(even)]:bg-[#fafaf9] [&_tbody_tr:hover]:bg-[#ededeb]", className)} {...props} />
    </div>
  );
}
export function Th({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      className={clsx("border-b border-line bg-[#f6f6f5] px-4 py-3 text-left text-xs font-extrabold tracking-wider text-[#3d4045] uppercase whitespace-nowrap", className)}
      {...props}
    />
  );
}
export function Td({ className, ...props }: ComponentProps<"td">) {
  return <td className={clsx("border-b border-[#e8e8e5] px-4 py-3 align-middle font-medium text-ink", className)} {...props} />;
}
