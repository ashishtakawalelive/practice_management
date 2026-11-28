"use client";

import Link from "next/link";
import clsx from "clsx";
import { Bell } from "lucide-react";
import { markAllRead } from "@/app/(app)/notifications/actions";

export type BellItem = { id: string; title: string; body: string | null; when: string; read: boolean };

export function NotificationBell({ items, unread }: { items: BellItem[]; unread: number }) {
  return (
    <details className="relative">
      <summary
        title="Notifications"
        className="squash relative flex cursor-pointer list-none rounded-full p-2.5 text-[var(--n-700)] hover:bg-[var(--n-100)] [&::-webkit-details-marker]:hidden"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-bold text-white ring-2 ring-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </summary>
      <div className="absolute right-0 z-40 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-white shadow-raised">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <p className="text-[15px] font-extrabold">Notifications</p>
          {unread > 0 && (
            <form action={markAllRead}>
              <button className="text-[13px] font-bold text-muted hover:text-ink">Mark all read</button>
            </form>
          )}
        </div>
        <ul className="stagger max-h-[60vh] divide-y divide-line overflow-y-auto">
          {items.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted">Nothing new.</li>}
          {items.map((n) => (
            <li key={n.id}>
              <Link href={`/notifications/open/${n.id}`} className={clsx("flex gap-2.5 px-4 py-3 hover:bg-[var(--n-50)]", !n.read && "bg-[var(--n-50)]")}>
                <span className={clsx("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-ink")} />
                <span className="min-w-0">
                  <span className={clsx("block text-sm text-ink", n.read ? "font-medium" : "font-bold")}>{n.title}</span>
                  {n.body && <span className="block truncate text-[13px] text-muted">{n.body}</span>}
                  <span className="block text-xs text-muted">{n.when}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/notifications" className="block border-t border-line px-4 py-2.5 text-center text-[13px] font-bold text-ink hover:bg-[var(--n-50)]">
          See all notifications
        </Link>
      </div>
    </details>
  );
}
