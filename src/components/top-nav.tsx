"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { BookOpen, ChevronDown, LogOut, Plus, Search, Settings } from "lucide-react";
import { APP_NAME } from "@/lib/constants";
import { LogoMark } from "./logo";
import { Avatar, buttonClass } from "./ui";
import { NotificationBell, type BellItem } from "./notification-bell";
import { ThemePicker } from "./theme-picker";

type Sub = { href: string; label: string; badge?: number };
type Section = { key: string; label: string; home: string; subs: Sub[]; match: string[] };

const QUICK_CREATE = [
  { href: "/invoices/new", label: "Tax invoice" },
  { href: "/invoices/new?type=QUOTATION", label: "Quotation" },
  { href: "/issues/new", label: "Issue / task" },
  { href: "/clients", label: "Client" },
  { href: "/availability", label: "Leave / OOO / WFH" },
];

/**
 * Two-tier top navigation: sections across the first row, the active section's pages as tabs in the second.
 * Content keeps the full width of the screen.
 */
export function TopNav({
  projects,
  pendingDocs,
  pendingApprovals,
  canManage,
  user,
  logout,
  notifications,
  unread,
}: {
  projects: { key: string; name: string }[];
  pendingDocs: number;
  pendingApprovals: number;
  canManage: boolean;
  user: { name: string; role: string; designation: string | null };
  logout: () => Promise<void>;
  notifications: BellItem[];
  unread: number;
}) {
  const pathname = usePathname();

  const sections: Section[] = [
    {
      key: "home",
      label: "Home",
      home: "/dashboard",
      match: ["/dashboard", "/my-work", "/search", "/notifications"],
      subs: [
        { href: "/dashboard", label: "Dashboard" },
        { href: "/my-work", label: "My work" },
        { href: "/notifications", label: "Notifications" },
      ],
    },
    {
      key: "compliance",
      label: "Compliance",
      home: "/compliance",
      match: ["/compliance", "/documents", "/dsc", "/udin", "/files", "/notices"],
      subs: [
        { href: "/compliance", label: "Filing status" },
        { href: "/compliance/calendar", label: "Calendar" },
        { href: "/documents", label: "Pending documents", badge: pendingDocs },
        { href: "/notices", label: "Notices" },
        { href: "/dsc", label: "DSC tracker" },
        { href: "/udin", label: "UDIN register" },
        ...(canManage ? [{ href: "/compliance/setup", label: "Setup" }] : []),
      ],
    },
    {
      key: "clients",
      label: "Clients",
      home: "/clients",
      match: ["/clients"],
      subs: [
        { href: "/clients", label: "All clients" },
        { href: "/clients/import", label: "Import" },
      ],
    },
    {
      key: "projects",
      label: "Projects",
      home: "/projects",
      match: ["/projects", "/issues"],
      subs: [{ href: "/projects", label: "All projects" }, ...projects.slice(0, 6).map((p) => ({ href: `/projects/${p.key}/board`, label: p.key }))],
    },
    {
      key: "people",
      label: "People",
      home: "/availability",
      match: ["/availability", "/team"],
      subs: [
        { href: "/availability", label: "Availability", badge: canManage ? pendingApprovals : 0 },
        { href: "/team", label: "Team" },
      ],
    },
    {
      key: "billing",
      label: "Billing",
      home: "/invoices",
      match: ["/invoices", "/quotations", "/items"],
      subs: [
        { href: "/invoices", label: "Invoices" },
        { href: "/quotations", label: "Quotations" },
        { href: "/items", label: "Items & services" },
      ],
    },
    {
      key: "reports",
      label: "Reports",
      home: "/reports/workload",
      match: ["/reports", "/audit"],
      subs: [
        { href: "/reports/workload", label: "Staff workload" },
        ...(canManage
          ? [
              { href: "/reports/profitability", label: "Client profitability" },
              { href: "/audit", label: "Audit log" },
            ]
          : []),
      ],
    },
  ];

  const under = (prefix: string) => pathname === prefix || pathname.startsWith(prefix + "/");
  const active = sections.find((s) => s.match.some(under)) ?? (pathname.startsWith("/settings") ? null : sections[1]);

  // The most specific sub-tab wins (e.g. /compliance/setup over /compliance; /projects/GST over /projects).
  const activeSub = active
    ? [...active.subs]
        .sort((a, b) => b.href.length - a.href.length)
        .find((s) => {
          const base = s.href.replace(/\/board$/, "");
          if (s.href === "/compliance") return pathname === "/compliance" || pathname.startsWith("/compliance/tasks");
          return under(base);
        })?.href
    : null;

  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      {/* Tier 1: brand · sections · tools */}
      <div className="mx-auto flex min-h-16 max-w-[1440px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 md:flex-nowrap md:px-8 md:py-0">
        <Link href="/compliance" className="flex shrink-0 items-center gap-2.5">
          <LogoMark size={30} />
          {/* Stacked, so the two-word name leaves the sections their room. */}
          <span className="text-[14.5px] leading-[1.06] font-extrabold tracking-tight text-ink">
            {APP_NAME.split(" ").map((word) => (
              <span key={word} className="block">{word}</span>
            ))}
          </span>
        </Link>

        <nav className="order-last -mx-1 flex w-full min-w-0 items-center gap-1 overflow-x-auto pb-1 md:order-none md:mx-0 md:w-auto md:pb-0" aria-label="Sections">
          {sections.map((s) => {
            const on = active?.key === s.key;
            return (
              <Link
                key={s.key}
                href={s.home}
                className={clsx(
                  "squash relative rounded-full px-3 py-2 text-[14.5px] font-bold whitespace-nowrap",
                  on ? "bg-brand-600 text-white" : "text-[var(--n-700)] hover:bg-[var(--n-100)] hover:text-ink",
                )}
              >
                {s.label}
              </Link>
            );
          })}
        </nav>

        {/* User guide: deliberately unlike the section pills so new users spot it. */}
        <Link href="/guide" title="Step-by-step user guide" className="guide-pill squash">
          <BookOpen className="h-4 w-4" />
          <span className="min-[1400px]:hidden">Guide</span>
          <span className="hidden min-[1400px]:inline">User guide</span>
          <span className="guide-pill-dot" aria-hidden="true" />
        </Link>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <button
            onClick={() => window.dispatchEvent(new Event("open-command-bar"))}
            aria-label="Search"
            className="squash flex h-10 w-10 items-center justify-center gap-2 rounded-full border border-[var(--n-300)] bg-[var(--n-50)] text-left text-sm font-medium text-[var(--n-600)] hover:border-[var(--n-400)] hover:text-ink min-[1400px]:w-40 min-[1400px]:justify-start min-[1400px]:px-3.5"
          >
            <Search className="h-4 w-4" />
            <span className="hidden flex-1 whitespace-nowrap min-[1400px]:inline">Search…</span>
            <kbd className="hidden rounded-md border border-[var(--n-300)] bg-white px-1.5 font-mono text-[11.5px] whitespace-nowrap text-[var(--n-600)] min-[1400px]:inline">Ctrl K</kbd>
          </button>

          <details className="relative">
            <summary className={buttonClass("primary", "md", "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">New</span> <ChevronDown className="hidden h-4 w-4 opacity-70 sm:block" />
            </summary>
            <div className="stagger absolute right-0 z-40 mt-2 w-60 rounded-2xl border border-line bg-white p-1.5 shadow-raised">
              {QUICK_CREATE.map((q) => (
                <Link key={q.href} href={q.href} className="block rounded-xl px-3.5 py-2.5 text-sm font-bold text-ink hover:bg-[var(--n-100)]">
                  {q.label}
                </Link>
              ))}
            </div>
          </details>

          <NotificationBell items={notifications} unread={unread} />
          <ThemePicker />

          <Link
            href="/settings"
            title="Firm settings"
            className={clsx("squash hidden rounded-full p-2.5 sm:inline-flex", under("/settings") ? "bg-brand-600 text-white" : "text-[var(--n-700)] hover:bg-[var(--n-100)]")}
          >
            <Settings className="h-[18px] w-[18px]" />
          </Link>

          <div className="flex items-center gap-2 border-l border-line pl-2 sm:gap-2.5 sm:pl-3">
            {/* The 1440px bar has no room for the name beside the guide pill, so it shows on hover. */}
            <Avatar name={user.name} size={34} title={[user.name, user.role, user.designation].filter(Boolean).join(" · ")} />
            <form action={logout}>
              <button title="Sign out" className="squash rounded-full p-2 text-[var(--n-700)] hover:bg-[var(--n-100)] hover:text-ink">
                <LogOut className="h-[18px] w-[18px]" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Tier 2: pages of the active section */}
      {active && (
        <div className="border-t border-line bg-[var(--n-50)]">
          <nav className="mx-auto flex h-12 max-w-[1440px] items-center gap-1 overflow-x-auto px-3 md:px-8" aria-label={`${active.label} pages`}>
            {active.subs.map((s) => {
              const on = activeSub === s.href;
              return (
                <Link
                  key={s.href}
                  href={s.href}
                  className={clsx(
                    "relative flex h-12 items-center gap-2 px-3 text-[14px] font-semibold whitespace-nowrap transition",
                    on ? "text-ink" : "text-[var(--n-600)] hover:text-ink",
                  )}
                >
                  {s.label}
                  {!!s.badge && <span className="rounded-full bg-brand-600 px-2 py-px text-[11.5px] font-bold text-white">{s.badge}</span>}
                  <span className={clsx("absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-ink transition-transform duration-200", on ? "scale-x-100" : "scale-x-0")} />
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
