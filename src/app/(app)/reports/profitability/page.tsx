import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { todayIST } from "@/lib/dates";
import { formatINR } from "@/lib/gst";
import { Card, PageHeader, Stat, Table, Td, Th, buttonClass, cn } from "@/components/ui";

export const metadata = { title: "Client profitability" };

export default async function ProfitabilityPage({ searchParams }: { searchParams: Promise<{ fy?: string }> }) {
  const user = await requireUser();
  if (!canManage(user)) return <p className="text-sm text-muted">Only managers can see profitability.</p>;
  const today = todayIST();
  const currentFy = today.getUTCMonth() >= 3 ? today.getUTCFullYear() : today.getUTCFullYear() - 1;
  const fy = parseInt((await searchParams).fy ?? "", 10) || currentFy;
  const start = new Date(Date.UTC(fy, 3, 1));
  const end = new Date(Date.UTC(fy + 1, 2, 31, 23, 59, 59));
  const fyLabel = `FY ${fy}-${String((fy + 1) % 100).padStart(2, "0")}`;

  const [clients, docs, logs, members] = await Promise.all([
    db.client.findMany({ where: { orgId: user.orgId }, select: { id: true, name: true, active: true }, orderBy: { name: "asc" } }),
    db.invoice.findMany({
      where: { orgId: user.orgId, docType: { in: ["INVOICE", "CREDIT_NOTE"] }, status: { notIn: ["DRAFT", "CANCELLED"] }, issueDate: { gte: start, lte: end } },
      select: { clientId: true, docType: true, subtotal: true, amountPaid: true, total: true },
    }),
    db.workLog.findMany({
      where: { date: { gte: start, lte: end }, OR: [{ complianceTask: { orgId: user.orgId } }, { issue: { orgId: user.orgId } }] },
      select: { minutes: true, user: { select: { id: true, costPerHour: true } }, complianceTask: { select: { clientId: true } }, issue: { select: { project: { select: { clientId: true } } } } },
    }),
    db.user.findMany({ where: { orgId: user.orgId, active: true }, select: { name: true, costPerHour: true } }),
  ]);

  const rows = new Map<string, { billed: number; collected: number; minutes: number; cost: number }>();
  const row = (id: string) => rows.get(id) ?? rows.set(id, { billed: 0, collected: 0, minutes: 0, cost: 0 }).get(id)!;
  for (const d of docs) {
    const r = row(d.clientId);
    const sign = d.docType === "CREDIT_NOTE" ? -1 : 1;
    r.billed += sign * d.subtotal;
    if (d.docType === "INVOICE") r.collected += d.amountPaid;
  }
  let internalMinutes = 0;
  for (const l of logs) {
    const clientId = l.complianceTask?.clientId ?? l.issue?.project.clientId ?? null;
    if (!clientId) {
      internalMinutes += l.minutes;
      continue;
    }
    const r = row(clientId);
    r.minutes += l.minutes;
    r.cost += (l.minutes / 60) * (l.user.costPerHour ?? 0);
  }

  const list = clients
    .map((c) => ({ client: c, ...(rows.get(c.id) ?? { billed: 0, collected: 0, minutes: 0, cost: 0 }) }))
    .filter((r) => r.billed || r.minutes)
    .map((r) => ({ ...r, margin: r.billed - r.cost, perHour: r.minutes ? r.billed / (r.minutes / 60) : null }))
    .sort((a, b) => b.margin - a.margin);
  const totals = list.reduce((s, r) => ({ billed: s.billed + r.billed, cost: s.cost + r.cost, minutes: s.minutes + r.minutes }), { billed: 0, cost: 0, minutes: 0 });
  const noRate = members.filter((m) => !m.costPerHour);
  const hrs = (m: number) => (m / 60).toFixed(1);

  return (
    <>
      <PageHeader
        title="Client profitability"
        subtitle="Fees billed (excluding GST, net of credit notes) against the cost of hours logged on each client's tasks and projects."
        actions={
          <div className="flex items-center gap-1">
            <Link href={`?fy=${fy - 1}`} className={buttonClass("ghost", "sm", "px-1.5")} aria-label="Previous year">
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <span className="w-24 text-center text-sm font-semibold">{fyLabel}</span>
            <Link href={`?fy=${fy + 1}`} className={buttonClass("ghost", "sm", "px-1.5")} aria-label="Next year">
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        }
      />
      {noRate.length > 0 && (
        <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          No cost rate set for {noRate.map((m) => m.name).join(", ")} — their hours count as ₹0 cost. Set cost per hour on the{" "}
          <Link href="/team" className="font-medium underline">
            Team
          </Link>{" "}
          page.
        </p>
      )}
      <div className="stagger focus-group mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Billed (ex-GST)" value={formatINR(totals.billed)} />
        <Stat label="Cost of time" value={formatINR(totals.cost)} hint={`${hrs(totals.minutes)} h on clients`} />
        <Stat label="Margin" value={formatINR(totals.billed - totals.cost)} tone={totals.billed - totals.cost < 0 ? "red" : undefined} hint={totals.billed ? `${Math.round(((totals.billed - totals.cost) / totals.billed) * 100)}%` : undefined} />
        <Stat label="Internal / unassigned time" value={`${hrs(internalMinutes)} h`} hint="Not linked to a client" />
      </div>
      <Card>
        <Table>
          <thead>
            <tr>
              <Th>Client</Th>
              <Th className="text-right">Billed</Th>
              <Th className="text-right">Collected</Th>
              <Th className="text-right">Hours</Th>
              <Th className="text-right">Cost</Th>
              <Th className="text-right">Margin</Th>
              <Th className="text-right">Billed / hour</Th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && (
              <tr>
                <Td colSpan={7} className="py-8 text-center text-sm text-muted">
                  No billing or logged time in {fyLabel}.
                </Td>
              </tr>
            )}
            {list.map((r) => {
              const pct = r.billed ? Math.round((r.margin / r.billed) * 100) : null;
              return (
                <tr key={r.client.id} className="hover:bg-canvas/50">
                  <Td>
                    <Link href={`/clients/${r.client.id}`} className="font-medium hover:text-brand-700">
                      {r.client.name}
                    </Link>
                  </Td>
                  <Td className="text-right tabular-nums">{formatINR(r.billed)}</Td>
                  <Td className="text-right tabular-nums text-muted">{formatINR(r.collected)}</Td>
                  <Td className="text-right tabular-nums">{hrs(r.minutes)}</Td>
                  <Td className="text-right tabular-nums text-muted">{formatINR(r.cost)}</Td>
                  <Td className={cn("text-right font-medium tabular-nums", r.margin < 0 ? "text-red-600" : "text-emerald-700")}>
                    {formatINR(r.margin)} {pct != null && <span className="text-xs font-normal text-muted">({pct}%)</span>}
                  </Td>
                  <Td className="text-right tabular-nums">{r.perHour != null ? formatINR(r.perHour) : "—"}</Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
