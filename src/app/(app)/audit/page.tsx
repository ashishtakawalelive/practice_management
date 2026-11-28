import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/dates";
import { Avatar, Badge, Card, EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Audit log" };

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  if (!canManage(user)) return <p className="text-sm text-muted">Only managers can see the audit log.</p>;
  const { q } = await searchParams;
  const logs = await db.auditLog.findMany({
    where: {
      orgId: user.orgId,
      ...(q ? { OR: [{ summary: { contains: q, mode: "insensitive" as const } }, { action: { contains: q, mode: "insensitive" as const } }, { actor: { name: { contains: q, mode: "insensitive" as const } } }] } : {}),
    },
    include: { actor: true },
    orderBy: { createdAt: "desc" },
    take: 300,
  });

  return (
    <>
      <PageHeader
        title="Audit log"
        subtitle="Who did what: filings, approvals, invoices, payments, team and settings changes. Latest 300 entries."
        actions={
          <form>
            <input name="q" defaultValue={q} placeholder="Search person, action or text" className="field h-9 w-72" />
          </form>
        }
      />
      <Card>
        {logs.length === 0 ? (
          <EmptyState title="Nothing logged yet" />
        ) : (
          <ul className="divide-y divide-line">
            {logs.map((l) => (
              <li key={l.id} className="flex items-start gap-3 px-4 py-2.5 text-sm">
                <Avatar name={l.actor?.name} size={24} />
                <div className="min-w-0 flex-1">
                  <span className="font-medium">{l.actor?.name ?? "System"}</span> <span className="text-muted">{l.summary}</span>
                </div>
                <Badge className="font-mono font-normal">{l.action}</Badge>
                <span className="w-28 shrink-0 text-right text-xs text-muted">{formatDateTime(l.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
