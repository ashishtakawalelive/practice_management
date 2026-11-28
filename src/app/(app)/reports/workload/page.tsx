import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { addDays, todayIST } from "@/lib/dates";
import { WEEKLY_OFF } from "@/lib/calendar";
import { AVAILABILITY_UNAVAILABLE } from "@/lib/constants";
import { Avatar, Card, PageHeader, Table, Td, Th, cn } from "@/components/ui";

export const metadata = { title: "Staff workload" };

export default async function WorkloadPage() {
  const user = await requireUser();
  const today = todayIST();
  const in7 = addDays(today, 7);
  const in14 = addDays(today, 14);

  const [members, tasks, issues, away] = await Promise.all([
    db.user.findMany({ where: { orgId: user.orgId, active: true }, orderBy: { name: "asc" } }),
    db.complianceTask.findMany({
      where: { orgId: user.orgId, status: { not: "FILED" }, dueDate: { lte: in14 } },
      select: { preparerId: true, reviewerId: true, status: true, dueDate: true },
    }),
    db.issue.groupBy({ by: ["assigneeId"], where: { orgId: user.orgId, status: { category: { not: "DONE" } } }, _count: true }),
    db.availabilityEntry.findMany({
      where: { orgId: user.orgId, status: "APPROVED", type: { in: [...AVAILABILITY_UNAVAILABLE] }, startDate: { lte: in14 }, endDate: { gte: today } },
    }),
  ]);

  const rows = members.map((m) => {
    const prep = tasks.filter((t) => t.preparerId === m.id);
    const overdue = tasks.filter((t) => (t.preparerId === m.id || t.reviewerId === m.id) && t.dueDate < today).length;
    const due7 = prep.filter((t) => t.dueDate >= today && t.dueDate <= in7).length;
    const due14 = prep.filter((t) => t.dueDate > in7 && t.dueDate <= in14).length;
    const review = tasks.filter((t) => t.reviewerId === m.id && t.status === "UNDER_REVIEW").length;
    const openIssues = issues.find((i) => i.assigneeId === m.id)?._count ?? 0;
    let daysAway = 0;
    for (const e of away.filter((a) => a.userId === m.id)) {
      for (let t = Math.max(e.startDate.getTime(), today.getTime()); t <= Math.min(e.endDate.getTime(), in14.getTime()); t += 86400000) {
        if (!WEEKLY_OFF.has(new Date(t).getUTCDay())) daysAway += e.halfDay ? 0.5 : 1;
      }
    }
    const load = overdue * 2 + due7 * 1.5 + review + due14 * 0.5 + openIssues * 0.25;
    return { m, overdue, due7, due14, review, openIssues, daysAway, load };
  });
  const maxLoad = Math.max(1, ...rows.map((r) => r.load));
  rows.sort((a, b) => b.load - a.load);

  return (
    <>
      <PageHeader title="Staff workload" subtitle="Who's overloaded before the next deadlines, and who's free. Counts compliance tasks as preparer and reviewer, plus open project issues and planned time off." />
      <Card>
        <Table>
          <thead>
            <tr>
              <Th>Member</Th>
              <Th className="text-right">Overdue</Th>
              <Th className="text-right">Due in 7 days</Th>
              <Th className="text-right">Due in 8–14 days</Th>
              <Th className="text-right">Waiting for their review</Th>
              <Th className="text-right">Open issues</Th>
              <Th className="text-right">Days away (next 14)</Th>
              <Th className="w-48">Load</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const pct = (r.load / maxLoad) * 100;
              const heavy = pct > 85 || (r.daysAway >= 3 && r.due7 > 1);
              return (
                <tr key={r.m.id} className="hover:bg-canvas/50">
                  <Td>
                    <Link href={`/compliance?staff=${r.m.id}`} className="flex items-center gap-2 hover:text-brand-700">
                      <Avatar name={r.m.name} size={24} />
                      <span>
                        <span className="text-sm font-medium">{r.m.name}</span>
                        <span className="block text-xs text-muted">{r.m.designation}</span>
                      </span>
                    </Link>
                  </Td>
                  <Td className={cn("text-right tabular-nums", r.overdue && "font-semibold text-red-600")}>{r.overdue}</Td>
                  <Td className="text-right tabular-nums">{r.due7}</Td>
                  <Td className="text-right tabular-nums text-muted">{r.due14}</Td>
                  <Td className={cn("text-right tabular-nums", r.review && "font-medium text-violet-700")}>{r.review}</Td>
                  <Td className="text-right tabular-nums text-muted">{r.openIssues}</Td>
                  <Td className={cn("text-right tabular-nums", r.daysAway >= 3 && "font-medium text-amber-700")}>{r.daysAway}</Td>
                  <Td>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className={cn("h-full rounded-full", heavy ? "bg-red-500" : pct > 55 ? "bg-amber-400" : "bg-emerald-500")} style={{ width: `${Math.max(4, pct)}%` }} />
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>
      <p className="mt-2 text-xs text-muted">Load weights: overdue ×2, due in 7 days ×1.5, review ×1, due in 8–14 days ×0.5, open issues ×0.25. Red = the busiest people (top ~15% of the heaviest load) or away 3+ days with several filings due this week; amber = above half.</p>
    </>
  );
}
