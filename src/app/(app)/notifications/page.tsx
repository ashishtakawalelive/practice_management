import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDateTime, relativeTime } from "@/lib/dates";
import { Card, EmptyState, PageHeader, cn } from "@/components/ui";
import { SubmitButton } from "@/components/form-bits";
import { markAllRead } from "./actions";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();
  const items = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 200 });
  const unread = items.filter((i) => !i.readAt).length;

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle={unread ? `${unread} unread` : "You're all caught up."}
        actions={
          unread > 0 && (
            <form action={markAllRead}>
              <SubmitButton variant="secondary">Mark all as read</SubmitButton>
            </form>
          )
        }
      />
      <Card>
        {items.length === 0 ? (
          <EmptyState title="No notifications yet">You&apos;ll be told here when work is assigned to you, sent for your review, sent back, filed, or when leave is decided.</EmptyState>
        ) : (
          <ul className="stagger divide-y divide-line">
            {items.map((n) => (
              <li key={n.id}>
                <Link href={`/notifications/open/${n.id}`} className={cn("flex items-start gap-3 px-5 py-3.5 hover:bg-[var(--n-50)]", !n.readAt && "bg-[var(--n-50)]")}>
                  <span className={cn("mt-2 h-2 w-2 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-ink")} />
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-[15px] text-ink", !n.readAt ? "font-bold" : "font-medium")}>{n.title}</p>
                    {n.body && <p className="mt-0.5 text-sm text-muted">{n.body}</p>}
                  </div>
                  <span className="shrink-0 text-[13px] text-muted" title={formatDateTime(n.createdAt)}>
                    {relativeTime(n.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
