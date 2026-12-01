"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { ArrowRight, Building2, CornerDownLeft, FileText, Search, Zap } from "lucide-react";

type Entry = { label: string; hint?: string; href: string; group: "Actions" | "Go to" | "Clients"; keywords?: string };

/**
 * Keyboard command bar (Ctrl+K / ⌘K or "/"): jump to any page, client or common action
 * without walking the sidebar. Falls back to full-text search.
 */
export function CommandBar({ clients, canManage }: { clients: { id: string; name: string }[]; canManage: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const entries = useMemo<Entry[]>(() => {
    const actions: Entry[] = [
      { group: "Actions", label: "New tax invoice", href: "/invoices/new", keywords: "bill gst" },
      { group: "Actions", label: "New quotation", href: "/invoices/new?type=QUOTATION", keywords: "estimate quote" },
      { group: "Actions", label: "Create issue / task", href: "/issues/new", keywords: "jira ticket" },
      { group: "Actions", label: "Mark leave, OOO or WFH", href: "/availability", keywords: "absent attendance holiday" },
      { group: "Actions", label: "Add a client", href: "/clients", keywords: "customer" },
      { group: "Actions", label: "Import clients from Excel / CSV", href: "/clients/import", keywords: "tally upload bulk" },
      { group: "Actions", label: "Record a notice", href: "/notices", keywords: "asmt drc 143 scrutiny" },
      { group: "Actions", label: "Chase pending documents", href: "/documents", keywords: "remind whatsapp email" },
      { group: "Actions", label: "My filings", hint: "Filing status filtered to you", href: "/compliance?staff=me", keywords: "my tasks" },
      ...(canManage ? [{ group: "Actions" as const, label: "Add team member", href: "/team", keywords: "user staff manager invite" }] : []),
    ];
    const pages: Entry[] = [
      { group: "Go to", label: "Filing status", href: "/compliance", keywords: "home grid compliance gstr tds" },
      { group: "Go to", label: "Dashboard", href: "/dashboard" },
      { group: "Go to", label: "My work", href: "/my-work" },
      { group: "Go to", label: "Clients", href: "/clients" },
      { group: "Go to", label: "Pending documents", href: "/documents" },
      { group: "Go to", label: "Notices", href: "/notices", keywords: "asmt drc 143 hearing reply demand" },
      { group: "Go to", label: "Due-date calendar", href: "/compliance/calendar", keywords: "deadlines month" },
      { group: "Go to", label: "Notifications", href: "/notifications", keywords: "bell alerts" },
      { group: "Go to", label: "DSC tracker", href: "/dsc", keywords: "digital signature expiry" },
      { group: "Go to", label: "UDIN register", href: "/udin" },
      { group: "Go to", label: "Projects", href: "/projects" },
      { group: "Go to", label: "Availability calendar", href: "/availability", keywords: "leave team calendar" },
      { group: "Go to", label: "Team", href: "/team" },
      { group: "Go to", label: "Invoices", href: "/invoices" },
      { group: "Go to", label: "Quotations", href: "/quotations" },
      { group: "Go to", label: "Items & services", href: "/items", keywords: "rate card sac hsn" },
      { group: "Go to", label: "Staff workload", href: "/reports/workload" },
      ...(canManage
        ? [
            { group: "Go to" as const, label: "Client profitability", href: "/reports/profitability" },
            { group: "Go to" as const, label: "Audit log", href: "/audit" },
            { group: "Go to" as const, label: "Compliance setup", href: "/compliance/setup", keywords: "due date extension" },
          ]
        : []),
      { group: "Go to", label: "Firm settings", href: "/settings", keywords: "gstin bank upi prefix" },
      { group: "Go to", label: "User guide", href: "/guide", keywords: "help how to tutorial steps" },
    ];
    const cl: Entry[] = clients.map((c) => ({ group: "Clients", label: c.name, hint: "Open client", href: `/clients/${c.id}` }));
    return [...actions, ...pages, ...cl];
  }, [clients, canManage]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return entries.filter((e) => e.group !== "Clients").slice(0, 14);
    const words = s.split(/\s+/);
    return entries.filter((e) => words.every((w) => `${e.label} ${e.keywords ?? ""} ${e.group}`.toLowerCase().includes(w))).slice(0, 14);
  }, [q, entries]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName));
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === "Escape") setOpen(false);
    }
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-command-bar", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("open-command-bar", onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQ("");
      setIndex(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => setIndex(0), [q]);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  const searchAll = q.trim() ? { label: `Search everything for “${q.trim()}”`, href: `/search?q=${encodeURIComponent(q.trim())}` } : null;
  const total = results.length + (searchAll ? 1 : 0);

  if (!open) return null;
  let lastGroup = "";

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-navy-950/50 px-4 pt-[12vh] backdrop-blur-[2px]" onMouseDown={() => setOpen(false)}>
      <div className="w-full max-w-xl overflow-hidden rounded-xl border border-line bg-white shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="h-5 w-5 text-slate-500" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIndex((i) => Math.min(total - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setIndex((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                const target = index < results.length ? results[index]?.href : searchAll?.href;
                if (target) go(target);
              }
            }}
            placeholder="Type a page, client or action…"
            className="h-14 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-slate-500 focus-visible:outline-none"
          />
          <kbd className="rounded border border-line bg-slate-50 px-1.5 py-0.5 font-mono text-xs text-slate-600">Esc</kbd>
        </div>
        <ul className="max-h-[55vh] overflow-y-auto py-2">
          {results.map((r, i) => {
            const header = r.group !== lastGroup ? r.group : null;
            lastGroup = r.group;
            const Icon = r.group === "Actions" ? Zap : r.group === "Clients" ? Building2 : FileText;
            return (
              <li key={`${r.group}-${r.href}-${r.label}`}>
                {header && <p className="px-4 pt-2 pb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">{header}</p>}
                <button
                  onMouseEnter={() => setIndex(i)}
                  onClick={() => go(r.href)}
                  className={clsx("flex w-full items-center gap-3 px-4 py-2.5 text-left text-[15px]", i === index ? "bg-brand-50 text-brand-900" : "text-ink")}
                >
                  <Icon className={clsx("h-4 w-4 shrink-0", i === index ? "text-brand-600" : "text-slate-400")} />
                  <span className="flex-1 truncate font-medium">{r.label}</span>
                  {r.hint && <span className="text-[13px] text-muted">{r.hint}</span>}
                  {i === index && <CornerDownLeft className="h-4 w-4 text-brand-600" />}
                </button>
              </li>
            );
          })}
          {searchAll && (
            <li>
              <button
                onMouseEnter={() => setIndex(results.length)}
                onClick={() => go(searchAll.href)}
                className={clsx("flex w-full items-center gap-3 border-t border-line px-4 py-3 text-left text-[15px]", index === results.length ? "bg-brand-50 text-brand-900" : "text-ink")}
              >
                <ArrowRight className="h-4 w-4 text-slate-400" />
                <span className="flex-1 font-medium">{searchAll.label}</span>
              </button>
            </li>
          )}
          {results.length === 0 && !searchAll && <li className="px-4 py-6 text-center text-sm text-muted">Nothing matches.</li>}
        </ul>
        <div className="flex gap-4 border-t border-line bg-slate-50 px-4 py-2 text-xs text-slate-600">
          <span>↑↓ to move</span>
          <span>Enter to open</span>
          <span>Ctrl K or / to toggle</span>
        </div>
      </div>
    </div>
  );
}
