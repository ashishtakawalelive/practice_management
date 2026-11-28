import Link from "next/link";
import { byClient, clientScope } from "@/lib/scope";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { parseMonthParam, TASK_STATUS_META } from "@/lib/compliance";
import { addDays, isoDate, todayIST } from "@/lib/dates";
import { Card, PageHeader, buttonClass, cn } from "@/components/ui";

export const metadata = { title: "Due-date calendar" };

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ month?: string; staff?: string }> }) {
  const user = await requireUser();
  const scope = await clientScope(user);
  const sp = await searchParams;
  const mo = parseMonthParam(sp.month);
  const today = todayIST();
  const staff = sp.staff === "me" ? user.id : undefined;

  // Calendar grid: full weeks (Mon–Sun) covering the month.
  const lead = (mo.start.getUTCDay() + 6) % 7;
  const gridStart = addDays(mo.start, -lead);
  const trail = 6 - ((mo.end.getUTCDay() + 6) % 7);
  const gridEnd = addDays(mo.end, trail);
  const days: Date[] = [];
  for (let d = gridStart; d <= gridEnd; d = addDays(d, 1)) days.push(d);

  const [tasks, notices, holidays] = await Promise.all([
    db.complianceTask.findMany({
      where: { orgId: user.orgId, ...byClient(scope), dueDate: { gte: gridStart, lte: gridEnd }, ...(staff ? { OR: [{ preparerId: staff }, { reviewerId: staff }] } : {}) },
      include: { client: { select: { name: true } }, complianceType: { select: { name: true } } },
      orderBy: [{ complianceTypeId: "asc" }],
    }),
    db.notice.findMany({
      where: { orgId: user.orgId, ...byClient(scope), status: { not: "CLOSED" }, OR: [{ responseDue: { gte: gridStart, lte: gridEnd } }, { hearingDate: { gte: gridStart, lte: gridEnd } }] },
      include: { client: { select: { name: true } } },
    }),
    db.holiday.findMany({ where: { orgId: user.orgId, date: { gte: gridStart, lte: gridEnd } } }),
  ]);
  const key = (d: Date) => isoDate(d);
  const byDay = new Map<string, typeof tasks>();
  for (const t of tasks) byDay.set(key(t.dueDate), [...(byDay.get(key(t.dueDate)) ?? []), t]);
  const holidayOn = new Map(holidays.map((h) => [key(h.date), h.name]));

  return (
    <>
      <PageHeader
        title="Due-date calendar"
        subtitle="Every filing deadline and notice date for the month. Click a day to see its filings."
        actions={
          <div className="flex items-center gap-2">
            <Link href={`?month=${mo.key}${staff ? "" : "&staff=me"}`} className={buttonClass(staff ? "primary" : "secondary", "sm")}>
              My deadlines
            </Link>
            <Link href={`?month=${mo.prev}${staff ? "&staff=me" : ""}`} className={buttonClass("ghost", "sm", "px-2")} aria-label="Previous month">
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <span className="w-36 text-center text-[15px] font-extrabold">{mo.label}</span>
            <Link href={`?month=${mo.next}${staff ? "&staff=me" : ""}`} className={buttonClass("ghost", "sm", "px-2")} aria-label="Next month">
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        }
      />
      <Card className="overflow-hidden">
        <div className="grid grid-cols-7 border-b border-line bg-[var(--n-50)]">
          {WEEKDAYS.map((w) => (
            <div key={w} className="px-3 py-2 text-xs font-extrabold tracking-wider text-[var(--n-700)] uppercase">
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d) => {
            const inMonth = d.getUTCMonth() === mo.m;
            const list = byDay.get(key(d)) ?? [];
            const dayNotices = notices.filter((n) => (n.responseDue && key(n.responseDue) === key(d)) || (n.hearingDate && key(n.hearingDate) === key(d)));
            const isToday = key(d) === key(today);
            const holiday = holidayOn.get(key(d));
            const open = list.filter((t) => t.status !== "FILED").length;
            return (
              <div key={key(d)} className={cn("min-h-32 border-r border-b border-line p-2 last:border-r-0 [&:nth-child(7n)]:border-r-0", !inMonth && "bg-[var(--n-50)]", d.getUTCDay() === 0 && "bg-[var(--n-50)]")}>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className={cn("flex h-7 w-7 items-center justify-center rounded-full text-sm font-extrabold", isToday ? "bg-ink text-white" : inMonth ? "text-ink" : "text-[var(--n-400)]")}>{d.getUTCDate()}</span>
                  {list.length > 0 && (
                    <Link href={`/compliance?month=${key(d).slice(0, 7)}`} className="text-xs font-bold text-muted hover:text-ink">
                      {open ? `${open} open` : "all filed"}
                    </Link>
                  )}
                </div>
                {holiday && <p className="mb-1 truncate text-xs font-semibold text-muted">{holiday}</p>}
                <div className="space-y-1">
                  {list.slice(0, 4).map((t) => (
                    <Link
                      key={t.id}
                      href={`/compliance/tasks/${t.id}`}
                      title={`${t.complianceType.name} · ${t.client.name} · ${TASK_STATUS_META[t.status].label}`}
                      className={cn("block truncate rounded-md px-1.5 py-0.5 text-xs font-semibold", TASK_STATUS_META[t.status].cell, t.status !== "FILED" && t.dueDate < today && "ring-2 ring-red-500")}
                    >
                      {t.complianceType.name} · {t.client.name}
                    </Link>
                  ))}
                  {list.length > 4 && <p className="px-1 text-xs font-bold text-muted">+{list.length - 4} more</p>}
                  {dayNotices.map((n) => (
                    <Link key={n.id} href={`/notices/${n.id}`} className="block truncate rounded-md border border-red-200 bg-red-50 px-1.5 py-0.5 text-xs font-bold text-red-700">
                      {n.hearingDate && key(n.hearingDate) === key(d) ? "Hearing" : "Reply"}: {n.noticeType} · {n.client.name}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </>
  );
}
