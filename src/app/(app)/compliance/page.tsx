import Link from "next/link";
import { byClient, clientScope } from "@/lib/scope";
import { ChevronLeft, ChevronRight, Settings2 } from "lucide-react";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { ensureComplianceTypes, parseMonthParam, TASK_STATUS_META } from "@/lib/compliance";
import { addDays, formatDateShort, todayIST } from "@/lib/dates";
import { Card, EmptyState, PageHeader, Stat, buttonClass, cn } from "@/components/ui";
import { AutoSubmitSelect, SubmitButton } from "@/components/form-bits";
import { generateForMonth } from "./actions";

export const metadata = { title: "Filing status" };

type SP = { month?: string; type?: string; staff?: string; status?: string; older?: string; generated?: string };

export default async function CompliancePage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireUser();
  const scope = await clientScope(user);
  await ensureComplianceTypes(user.orgId);
  const sp = await searchParams;
  const mo = parseMonthParam(sp.month);
  const today = todayIST();
  const manager = canManage(user);
  const includeOlder = sp.older !== "0";
  const staff = sp.staff === "me" ? user.id : sp.staff;

  const [types, users, tasks, dscSoon] = await Promise.all([
    db.complianceType.findMany({ where: { orgId: user.orgId, active: true }, orderBy: { position: "asc" } }),
    db.user.findMany({ where: { orgId: user.orgId, active: true }, orderBy: { name: "asc" } }),
    db.complianceTask.findMany({
      where: {
        orgId: user.orgId,
        ...byClient(scope),
        AND: [
          { OR: [{ dueDate: { gte: mo.start, lte: mo.end } }, ...(includeOlder ? [{ dueDate: { lt: mo.start }, status: { not: "FILED" } }] : [])] },
          ...(staff ? [{ OR: [{ preparerId: staff }, { reviewerId: staff }] }] : []),
        ],
        ...(sp.type ? { complianceTypeId: sp.type } : {}),
        ...(sp.status ? { status: sp.status } : {}),
      },
      include: { client: { select: { id: true, name: true } }, complianceType: { select: { id: true, name: true, position: true } }, preparer: { select: { name: true } }, _count: { select: { documents: { where: { status: "PENDING" } } } } },
      orderBy: { dueDate: "asc" },
    }),
    db.dsc.count({ where: { orgId: user.orgId, expiresOn: { lte: addDays(today, 30) } } }),
  ]);

  const visible = tasks;

  const isOverdue = (t: (typeof visible)[number]) => t.status !== "FILED" && t.dueDate < today;
  const stats = {
    total: visible.length,
    filed: visible.filter((t) => t.status === "FILED").length,
    review: visible.filter((t) => t.status === "UNDER_REVIEW").length,
    docs: visible.filter((t) => t.status === "DOCS_PENDING").length,
    overdue: visible.filter(isOverdue).length,
  };

  const typeCols = types.filter((t) => visible.some((v) => v.complianceTypeId === t.id));
  const clients = [...new Map(visible.map((t) => [t.client.id, t.client])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const cell = (clientId: string, typeId: string) => visible.filter((t) => t.clientId === clientId && t.complianceTypeId === typeId);

  const q = (extra: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, generated: undefined, ...extra }).filter(([, v]) => v) as [string, string][]);
    return `?${p.toString()}`;
  };

  return (
    <>
      <PageHeader
        title="Filing status"
        subtitle="Every client's compliances due this month. Overdue work from earlier months is carried over."
        actions={
          manager && (
            <>
              <Link href="/compliance/setup" className={buttonClass("secondary", "md")}>
                <Settings2 className="h-4 w-4" /> Compliance setup
              </Link>
              <form action={generateForMonth.bind(null, mo.key)}>
                <SubmitButton pendingText="Generating…">Generate tasks for {mo.label}</SubmitButton>
              </form>
            </>
          )
        }
      />

      {sp.generated && (
        <p className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {sp.generated === "0" ? "No new tasks — everything due this month already exists." : `Created ${sp.generated} new tasks.`}
        </p>
      )}
      {dscSoon > 0 && (
        <Link href="/dsc" className="mb-4 flex items-center justify-between rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 hover:bg-amber-100">
          <span>
            <strong>{dscSoon}</strong> digital signature certificate{dscSoon > 1 ? "s have" : " has"} expired or expire within 30 days
          </span>
          <span className="font-medium">View DSC tracker →</span>
        </Link>
      )}

      <div className="stagger focus-group mb-6 grid grid-cols-2 gap-4 md:grid-cols-5">
        <Stat label="Tasks" value={stats.total} />
        <Stat label="Filed" value={`${stats.filed}`} hint={stats.total ? `${Math.round((stats.filed / stats.total) * 100)}% done` : undefined} />
        <Stat label="Under review" value={stats.review} href={q({ status: "UNDER_REVIEW" })} />
        <Stat label="Docs pending" value={stats.docs} tone={stats.docs ? "amber" : undefined} href="/documents" />
        <Stat label="Overdue" value={stats.overdue} tone={stats.overdue ? "red" : undefined} />
      </div>

      <form method="get" className="mb-3 flex flex-wrap items-center gap-2">
        <input type="hidden" name="month" value={mo.key} />
        <div className="flex items-center gap-1">
          <Link href={q({ month: mo.prev })} className={buttonClass("ghost", "sm", "px-1.5")} aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <span className="w-32 text-center text-sm font-semibold">{mo.label}</span>
          <Link href={q({ month: mo.next })} className={buttonClass("ghost", "sm", "px-1.5")} aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
        <AutoSubmitSelect name="type" defaultValue={sp.type ?? ""} className="field h-8 w-auto py-1 text-xs">
          <option value="">All compliances</option>
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </AutoSubmitSelect>
        <AutoSubmitSelect name="staff" defaultValue={sp.staff ?? ""} className="field h-8 w-auto py-1 text-xs">
          <option value="">All staff</option>
          <option value="me">My tasks</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </AutoSubmitSelect>
        <AutoSubmitSelect name="status" defaultValue={sp.status ?? ""} className="field h-8 w-auto py-1 text-xs">
          <option value="">All statuses</option>
          {Object.entries(TASK_STATUS_META).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </AutoSubmitSelect>
        <AutoSubmitSelect name="older" defaultValue={includeOlder ? "1" : "0"} className="field h-8 w-auto py-1 text-xs">
          <option value="1">Include older overdue</option>
          <option value="0">This month only</option>
        </AutoSubmitSelect>
        <div className="ml-auto flex flex-wrap gap-2 text-[12px] text-muted">
          {Object.entries(TASK_STATUS_META).map(([k, v]) => (
            <span key={k} className="inline-flex items-center gap-1">
              <span className={cn("rounded px-1 font-semibold", v.cell)}>{v.short}</span>
              {v.label}
            </span>
          ))}
          <span className="inline-flex items-center gap-1">
            <span className="rounded border-2 border-red-500 px-1">!</span> Overdue
          </span>
        </div>
      </form>

      <Card>
        {visible.length === 0 ? (
          <EmptyState
            title={`No compliance tasks for ${mo.label}`}
            action={
              manager && (
                <form action={generateForMonth.bind(null, mo.key)}>
                  <SubmitButton pendingText="Generating…">Generate tasks for {mo.label}</SubmitButton>
                </form>
              )
            }
          >
            First tick the compliances that apply to each client (open a client → Applicable compliances). Then generate this month&apos;s tasks. A daily job also generates them automatically.
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 min-w-52 border-b border-line bg-canvas px-3 py-2 text-left text-xs font-medium text-muted">Client</th>
                  {typeCols.map((t) => (
                    <th key={t.id} className="min-w-28 border-b border-l border-line bg-canvas px-2 py-2 text-left text-xs font-medium text-muted">
                      {t.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="focus-rows">
                {clients.map((c) => (
                  <tr key={c.id} className="hover:bg-canvas/40">
                    <td className="sticky left-0 z-10 border-b border-line bg-white px-3 py-2">
                      <Link href={`/clients/${c.id}`} className="font-medium hover:text-brand-700">
                        {c.name}
                      </Link>
                    </td>
                    {typeCols.map((t) => (
                      <td key={t.id} className="border-b border-l border-line px-1.5 py-1.5 align-top">
                        <div className="flex flex-col gap-1">
                          {cell(c.id, t.id).map((task) => {
                            const meta = TASK_STATUS_META[task.status];
                            const late = isOverdue(task);
                            return (
                              <Link
                                key={task.id}
                                href={`/compliance/tasks/${task.id}`}
                                title={`${t.name} · ${task.periodLabel} · due ${formatDateShort(task.dueDate)} · ${meta.label}${task.preparer ? ` · ${task.preparer.name}` : ""}`}
                                className={cn("block rounded px-1.5 py-1 text-[12px] leading-tight transition hover:ring-2 hover:ring-brand-300", meta.cell, late && "ring-2 ring-red-500")}
                              >
                                <span className="font-semibold">{meta.short}</span> <span className="opacity-80">{task.periodLabel}</span>
                                <span className={cn("block text-[11.5px]", late ? "font-semibold text-red-700" : "opacity-70")}>
                                  due {formatDateShort(task.dueDate)}
                                  {task._count.documents > 0 && ` · ${task._count.documents} docs`}
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
