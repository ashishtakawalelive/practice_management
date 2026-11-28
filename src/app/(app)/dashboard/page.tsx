import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarClock, ClipboardCheck, FileClock, IndianRupee, Plus, Sparkles, Users } from "lucide-react";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { availabilityOn } from "@/lib/availability";
import { addDays, formatDate, formatDateShort, relativeTime, todayIST } from "@/lib/dates";
import { formatINR } from "@/lib/gst";
import { TASK_STATUS_META } from "@/lib/compliance";
import { Avatar, Badge, EmptyState, ProgressRing, buttonClass, cn } from "@/components/ui";
import { byClient, clientScope } from "@/lib/scope";

export const metadata = { title: "Home" };

const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default async function HomePage() {
  const user = await requireUser();
  const scope = await clientScope(user);
  const today = todayIST();
  const manager = canManage(user);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0));
  const scoped = { orgId: user.orgId, ...byClient(scope) };

  const [monthTasks, overdue, upcoming, toReview, myTasks, myIssues, away, members, pendingLeave, invoices, recent] = await Promise.all([
    db.complianceTask.findMany({ where: { ...scoped, dueDate: { gte: monthStart, lte: monthEnd } }, include: { client: true } }),
    db.complianceTask.count({ where: { ...scoped, status: { not: "FILED" }, dueDate: { lt: today } } }),
    db.complianceTask.findMany({
      where: { ...scoped, status: { not: "FILED" }, dueDate: { gte: today, lte: addDays(today, 14) } },
      include: { client: true, complianceType: true, preparer: true },
      orderBy: [{ dueDate: "asc" }],
      take: 7,
    }),
    db.complianceTask.count({ where: { ...scoped, status: "UNDER_REVIEW", ...(manager ? {} : { reviewerId: user.id }) } }),
    db.complianceTask.findMany({
      where: { ...scoped, status: { not: "FILED" }, OR: [{ preparerId: user.id }, { reviewerId: user.id, status: "UNDER_REVIEW" }] },
      include: { client: true, complianceType: true },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
    db.issue.findMany({
      where: { orgId: user.orgId, assigneeId: user.id, status: { category: { not: "DONE" } }, type: { not: "EPIC" } },
      include: { project: true },
      orderBy: [{ dueDate: "asc" }],
      take: 4,
    }),
    availabilityOn(user.orgId, today),
    db.user.findMany({ where: { orgId: user.orgId, active: true }, orderBy: { name: "asc" } }),
    manager ? db.availabilityEntry.count({ where: { orgId: user.orgId, status: "PENDING" } }) : Promise.resolve(0),
    db.invoice.findMany({ where: { ...scoped, docType: "INVOICE", status: { in: ["SENT", "PARTIAL"] } }, select: { total: true, amountPaid: true, dueDate: true } }),
    db.activity.findMany({
      where: { issue: { orgId: user.orgId } },
      include: { actor: true, issue: { include: { project: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  // Month progress, overall and per client.
  const filed = monthTasks.filter((t) => t.status === "FILED").length;
  const docsPending = monthTasks.filter((t) => t.status === "DOCS_PENDING").length;
  const perClient = [...monthTasks.reduce((m, t) => {
    const c = m.get(t.clientId) ?? { id: t.clientId, name: t.client.name, filed: 0, total: 0 };
    c.total++;
    if (t.status === "FILED") c.filed++;
    return m.set(t.clientId, c);
  }, new Map<string, { id: string; name: string; filed: number; total: number }>()).values()]
    .sort((a, b) => a.filed / a.total - b.filed / b.total || b.total - a.total)
    .slice(0, 5);

  // The friendly line: what matters most right now.
  const nextDue = upcoming[0]?.dueDate;
  const leftBeforeNext = nextDue ? upcoming.filter((t) => t.dueDate.getTime() === nextDue.getTime()).length : 0;
  const nudge =
    overdue > 0
      ? `${plural(overdue, "filing is", "filings are")} past due — worth clearing those first.`
      : nextDue
        ? `${plural(leftBeforeNext, "return")} left before the ${ordinal(nextDue.getUTCDate())}.`
        : "Nothing due in the next two weeks. Enjoy the quiet.";

  const outstanding = invoices.reduce((s, i) => s + i.total - i.amountPaid, 0);
  const overdueAmt = invoices.filter((i) => i.dueDate && i.dueDate < today).reduce((s, i) => s + i.total - i.amountPaid, 0);
  const out = members.filter((m) => away.get(m.id)?.unavailable);
  const hour = new Date(Date.now() + 5.5 * 3600 * 1000).getUTCHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const monthName = today.toLocaleString("en-IN", { month: "long", timeZone: "UTC" });

  return (
    <div className="stagger grid auto-rows-auto grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Hero */}
      <section className="tile relative border-[var(--b-100)] bg-[var(--b-50)] p-6 sm:col-span-2 lg:row-span-2 lg:p-7">
        <div className="relative flex h-full flex-col">
          <p className="text-[13px] font-bold text-muted">
            {formatDate(today)} · {user.org.name}
          </p>
          <h1 className="mt-2 text-[2rem] leading-tight font-bold text-ink lg:text-[2.4rem]">
            {greeting}, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-2 flex items-center gap-2 text-[15px] font-semibold text-[var(--n-700)]">
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--b-600)]" /> {nudge}
          </p>

          <div className="mt-auto flex flex-wrap items-end justify-between gap-5 pt-8">
            <div className="flex items-center gap-4">
              <ProgressRing value={filed} total={monthTasks.length} size={92} stroke={9} />
              <div>
                <p className="font-display text-[2rem] leading-none font-bold tabular-nums text-ink">
                  {filed}
                  <span className="text-lg text-muted">/{monthTasks.length}</span>
                </p>
                <p className="mt-1 text-sm font-semibold text-muted">{monthName} filings done</p>
              </div>
            </div>
            <Link
              href="/compliance"
              className={buttonClass("primary")}
            >
              Open filing status <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <BentoStat icon={AlertTriangle} label="Overdue" value={overdue} hint={overdue ? "Past their due date" : "Nothing late"} href="/compliance" danger={overdue > 0} />
      <BentoStat icon={CalendarClock} label="Due in 14 days" value={upcoming.length >= 7 ? "7+" : upcoming.length} hint={nextDue ? `Next on ${formatDateShort(nextDue)}` : "Clear runway"} href="/compliance/calendar" />
      <BentoStat icon={ClipboardCheck} label={manager ? "Awaiting review" : "Waiting on me"} value={toReview} hint={toReview ? "Ready for a checker" : "Review queue empty"} href="/compliance?status=UNDER_REVIEW" />
      <BentoStat icon={FileClock} label="Docs pending" value={docsPending} hint={docsPending ? "Chase clients for papers" : "All papers in"} href="/documents" />

      {/* Next deadlines */}
      <section className="tile sm:col-span-2">
        <TileHead title="Next deadlines" href="/compliance/calendar" link="Calendar" />
        {upcoming.length === 0 ? (
          <EmptyState title="Nothing due soon" art="done">
            No unfiled returns in the next 14 days.
          </EmptyState>
        ) : (
          <ul className="px-3 pb-3">
            {upcoming.map((t) => {
              const days = Math.round((t.dueDate.getTime() - today.getTime()) / 86400000);
              return (
                <li key={t.id}>
                  <Link href={`/compliance/tasks/${t.id}`} className="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-[var(--n-50)]">
                    <span className="flex w-11 shrink-0 flex-col items-center rounded-lg bg-[var(--b-50)] py-1 text-[var(--b-800)] ring-1 ring-[var(--b-100)]">
                      <span className="font-display text-base leading-none font-bold">{t.dueDate.getUTCDate()}</span>
                      <span className="text-[10px] font-bold uppercase">{t.dueDate.toLocaleString("en-IN", { month: "short", timeZone: "UTC" })}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-ink">
                        {t.complianceType.name} · {t.periodLabel}
                      </span>
                      <span className="block truncate text-[13px] font-medium text-muted">{t.client.name}</span>
                    </span>
                    <span className={cn("hidden rounded-md px-2 py-0.5 text-xs font-bold sm:inline", TASK_STATUS_META[t.status]?.cell)}>{TASK_STATUS_META[t.status]?.label}</span>
                    <span className="w-14 text-right text-xs font-bold text-muted">{days === 0 ? "Today" : days === 1 ? "Tomorrow" : `${days} days`}</span>
                    <Avatar name={t.preparer?.name} size={26} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Client progress */}
      <section className="tile">
        <TileHead title="Client progress" href="/clients" link="Clients" />
        {perClient.length === 0 ? (
          <EmptyState title="No filings this month" art="calendar" />
        ) : (
          <ul className="space-y-1 px-3 pb-3">
            {perClient.map((c) => (
              <li key={c.id}>
                <Link href={`/clients/${c.id}`} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-[var(--n-50)]">
                  <ProgressRing value={c.filed} total={c.total} size={38} stroke={4} label={`${c.filed}/${c.total}`} />
                  <span className="min-w-0 flex-1 truncate text-sm font-bold text-ink">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Team today */}
      <section className="tile">
        <TileHead title="Team today" href="/availability" link="Calendar" />
        <div className="px-5 pb-5">
          <div className="flex -space-x-2">
            {members.slice(0, 7).map((m) => (
              <span key={m.id} className={cn(away.get(m.id)?.unavailable && "opacity-40 grayscale")}>
                <Avatar name={m.name} size={36} />
              </span>
            ))}
          </div>
          <p className="mt-3 text-sm font-semibold text-ink">
            {members.length - out.length} of {members.length} in today
          </p>
          <ul className="mt-2 space-y-1.5">
            {members
              .filter((m) => away.get(m.id))
              .slice(0, 4)
              .map((m) => {
                const a = away.get(m.id)!;
                return (
                  <li key={m.id} className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="truncate font-medium text-muted">{m.name}</span>
                    <Badge tone={a.type === "WFH" ? "blue" : a.type === "ABSENT" ? "red" : "violet"}>{a.label}</Badge>
                  </li>
                );
              })}
          </ul>
          {manager && pendingLeave > 0 && (
            <Link href="/availability" className="mt-3 flex items-center justify-between rounded-xl bg-[var(--b-50)] px-3 py-2 text-[13px] font-bold text-[var(--b-800)] hover:bg-[var(--b-100)]">
              {plural(pendingLeave, "leave request")} to approve <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </section>

      {/* My work */}
      <section className="tile sm:col-span-2">
        <TileHead title="On my plate" href="/my-work" link="My work" />
        {myTasks.length + myIssues.length === 0 ? (
          <EmptyState title="You're all caught up" art="done">
            Nothing assigned to you right now.
          </EmptyState>
        ) : (
          <ul className="px-3 pb-3">
            {myTasks.map((t) => (
              <li key={t.id}>
                <Link href={`/compliance/tasks/${t.id}`} className="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-[var(--n-50)]">
                  <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", t.dueDate < today ? "bg-red-500" : "bg-[var(--b-500)]")} />
                  <span className="min-w-0 flex-1 truncate text-sm font-bold text-ink">
                    {t.complianceType.name} · <span className="font-medium text-muted">{t.client.name}</span>
                  </span>
                  <span className={cn("rounded-md px-2 py-0.5 text-xs font-bold", TASK_STATUS_META[t.status]?.cell)}>{TASK_STATUS_META[t.status]?.short}</span>
                  <span className={cn("w-14 text-right text-xs font-bold", t.dueDate < today ? "text-red-700" : "text-muted")}>{formatDateShort(t.dueDate)}</span>
                </Link>
              </li>
            ))}
            {myIssues.map((i) => (
              <li key={i.id}>
                <Link href={`/issues/${i.project.key}-${i.number}`} className="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-[var(--n-50)]">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[var(--n-400)]" />
                  <span className="min-w-0 flex-1 truncate text-sm font-bold text-ink">
                    {i.title} <span className="font-mono text-xs font-medium text-muted">{i.project.key}-{i.number}</span>
                  </span>
                  <span className="w-14 text-right text-xs font-bold text-muted">{i.dueDate ? formatDateShort(i.dueDate) : "—"}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Receivables */}
      <Link href="/invoices?filter=unpaid" className="tile group flex flex-col p-5">
        <span className="flex items-center gap-2 text-[13px] font-bold text-muted">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--b-50)] text-[var(--b-700)]">
            <IndianRupee className="h-4 w-4" />
          </span>
          Receivables
        </span>
        <p className="font-display mt-3 text-[1.9rem] leading-none font-bold tabular-nums text-ink">{formatINR(outstanding)}</p>
        <p className="mt-1 text-[13px] font-semibold text-muted">{plural(invoices.length, "unpaid invoice")}</p>
        <div className="mt-auto pt-5">
          <div className="flex h-2.5 overflow-hidden rounded-full bg-[var(--n-100)]">
            <span className="bg-red-400" style={{ width: `${outstanding ? (overdueAmt / outstanding) * 100 : 0}%` }} />
            <span className="bg-[var(--b-500)]" style={{ width: `${outstanding ? ((outstanding - overdueAmt) / outstanding) * 100 : 0}%` }} />
          </div>
          <p className="mt-2 flex justify-between text-xs font-bold">
            <span className="text-red-700">{formatINR(overdueAmt)} overdue</span>
            <span className="text-muted">{formatINR(outstanding - overdueAmt)} current</span>
          </p>
        </div>
      </Link>

      {/* Quick actions */}
      <section className="tile flex flex-col p-5">
        <p className="font-display text-[17px] font-bold text-ink">Quick start</p>
        <div className="mt-3 grid flex-1 grid-cols-2 gap-2">
          {[
            { href: "/invoices/new", label: "New invoice" },
            { href: "/clients", label: "Add client" },
            { href: "/availability", label: "Mark leave" },
            { href: "/documents", label: "Chase docs" },
          ].map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className="squash flex flex-col justify-between gap-3 rounded-xl border border-line bg-[var(--n-50)] p-3 text-[13px] font-bold text-ink hover:border-[var(--b-300)] hover:bg-[var(--b-50)]"
            >
              <Plus className="h-4 w-4 text-[var(--b-600)]" />
              {a.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Activity */}
      <section className="tile sm:col-span-2 lg:col-span-4">
        <TileHead title="Recent activity" icon={Users} />
        {recent.length === 0 ? (
          <EmptyState title="Quiet so far" art="team" />
        ) : (
          <ul className="grid gap-x-6 px-3 pb-3 md:grid-cols-2">
            {recent.map((a) => (
              <li key={a.id}>
                <Link href={`/issues/${a.issue.project.key}-${a.issue.number}`} className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm hover:bg-[var(--n-50)]">
                  <Avatar name={a.actor.name} size={26} />
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-bold text-ink">{a.actor.name.split(" ")[0]}</span>{" "}
                    <span className="text-muted">
                      {a.action === "created" ? "created" : a.action === "logged_work" ? "logged work on" : a.action === "commented" ? "commented on" : `updated ${a.field} on`}
                    </span>{" "}
                    <span className="font-semibold text-ink">{a.issue.title}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-muted">{relativeTime(a.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function TileHead({ title, href, link, icon: Icon }: { title: string; href?: string; link?: string; icon?: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="flex items-center justify-between px-5 pt-4 pb-2">
      <h2 className="font-display flex items-center gap-2 text-[17px] font-bold text-ink">
        {Icon && <Icon className="h-4 w-4 text-[var(--b-600)]" />}
        {title}
      </h2>
      {href && (
        <Link href={href} className="inline-flex items-center gap-1 text-[13px] font-bold text-[var(--b-700)] hover:underline">
          {link} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

function BentoStat({
  icon: Icon,
  label,
  value,
  hint,
  href,
  danger,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  hint: string;
  href: string;
  danger?: boolean;
}) {
  return (
    <Link href={href} className={cn("tile group flex flex-col p-5", danger && "border-red-200 bg-red-50/60")}>
      <span className="flex items-center justify-between">
        <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", danger ? "bg-red-100 text-red-700" : "bg-[var(--b-50)] text-[var(--b-700)]")}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <ArrowRight className="h-4 w-4 -translate-x-1 text-muted opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
      </span>
      <p className={cn("font-display mt-4 text-[2.4rem] leading-none font-bold tabular-nums", danger ? "text-red-700" : "text-ink")}>{value}</p>
      <p className="mt-1.5 text-sm font-bold text-ink">{label}</p>
      <p className="text-[13px] font-medium text-muted">{hint}</p>
    </Link>
  );
}
