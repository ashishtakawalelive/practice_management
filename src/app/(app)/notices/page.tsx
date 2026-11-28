import Link from "next/link";
import { byClient, clientScope } from "@/lib/scope";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { NOTICE_AUTHORITIES, NOTICE_STATUS_LABEL } from "@/lib/constants";
import { addDays, formatDate, todayIST } from "@/lib/dates";
import { formatINR } from "@/lib/gst";
import { Avatar, Badge, Card, CardHeader, EmptyState, PageHeader, Stat, Table, Td, Th, cn } from "@/components/ui";
import { ActionForm } from "@/components/form-bits";
import { NoticeFields } from "./notice-form";
import { saveNotice } from "./actions";

export const metadata = { title: "Notices" };

const STATUS_TONE: Record<string, "gray" | "amber" | "blue" | "violet" | "green"> = { RECEIVED: "amber", DRAFTING: "blue", REPLIED: "violet", HEARING: "violet", CLOSED: "green" };

export default async function NoticesPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const user = await requireUser();
  const scope = await clientScope(user);
  const { show } = await searchParams;
  const today = todayIST();
  const [notices, clients, users] = await Promise.all([
    db.notice.findMany({
      where: { orgId: user.orgId, ...byClient(scope), ...(show === "closed" ? { status: "CLOSED" } : show === "all" ? {} : { status: { not: "CLOSED" } }) },
      include: { client: true, assignee: true, _count: { select: { attachments: true } } },
      orderBy: [{ responseDue: "asc" }, { issueDate: "desc" }],
    }),
    db.client.findMany({ where: { orgId: user.orgId, active: true, ...(scope ? { id: { in: scope } } : {}) }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.user.findMany({ where: { orgId: user.orgId, active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const open = notices.filter((n) => n.status !== "CLOSED");
  const nextDate = (n: (typeof notices)[number]) => [n.responseDue, n.hearingDate].filter((d): d is Date => !!d && d >= today).sort((a, b) => a.getTime() - b.getTime())[0] ?? null;
  const overdue = open.filter((n) => n.responseDue && n.responseDue < today && n.status !== "REPLIED").length;
  const dueWeek = open.filter((n) => {
    const d = nextDate(n);
    return d && d <= addDays(today, 7);
  }).length;
  const demand = open.reduce((s, n) => s + (n.amountDemanded ?? 0), 0);

  return (
    <>
      <PageHeader
        title="Notices"
        subtitle="Department notices for your clients — reply deadlines, hearings and outcomes in one place."
        actions={
          <div className="flex gap-1 text-sm font-bold">
            {[
              ["", "Open"],
              ["closed", "Closed"],
              ["all", "All"],
            ].map(([k, l]) => (
              <Link key={k} href={k ? `?show=${k}` : "/notices"} className={cn("rounded-full px-3 py-1.5", (show ?? "") === k ? "bg-ink text-white" : "text-muted hover:bg-[var(--n-100)]")}>
                {l}
              </Link>
            ))}
          </div>
        }
      />
      <div className="stagger focus-group mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Open notices" value={open.length} />
        <Stat label="Reply overdue" value={overdue} tone={overdue ? "red" : undefined} />
        <Stat label="Due in 7 days" value={dueWeek} hint="Reply or hearing" />
        <Stat label="Demand under dispute" value={formatINR(demand)} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <Card>
          {notices.length === 0 ? (
            <EmptyState title="No notices here">Record a notice when a client receives one, and track it to closure.</EmptyState>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Notice</Th>
                  <Th>Client</Th>
                  <Th>Reply due</Th>
                  <Th>Hearing</Th>
                  <Th>Status</Th>
                  <Th>Handled by</Th>
                </tr>
              </thead>
              <tbody className="focus-rows">
                {notices.map((n) => {
                  const late = n.status !== "CLOSED" && n.status !== "REPLIED" && n.responseDue && n.responseDue < today;
                  return (
                    <tr key={n.id}>
                      <Td>
                        <Link href={`/notices/${n.id}`} className="font-bold hover:underline">
                          {n.noticeType}
                        </Link>
                        <p className="text-xs text-muted">
                          {NOTICE_AUTHORITIES[n.authority]}
                          {n.period && ` · ${n.period}`}
                          {n.amountDemanded ? ` · ${formatINR(n.amountDemanded)}` : ""}
                        </p>
                      </Td>
                      <Td className="text-sm">{n.client.name}</Td>
                      <Td className={cn("text-sm whitespace-nowrap", late && "font-bold text-red-700")}>{formatDate(n.responseDue)}</Td>
                      <Td className="text-sm whitespace-nowrap">{formatDate(n.hearingDate)}</Td>
                      <Td>
                        <span className="inline-flex gap-1">
                          <Badge tone={STATUS_TONE[n.status]}>{NOTICE_STATUS_LABEL[n.status]}</Badge>
                          {late && <Badge tone="red">Overdue</Badge>}
                        </span>
                      </Td>
                      <Td>
                        <span className="flex items-center gap-2 text-sm">
                          <Avatar name={n.assignee?.name} size={22} /> {n.assignee?.name ?? "—"}
                        </span>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card>
        <Card className="self-start">
          <CardHeader title="Record a notice" />
          <ActionForm action={saveNotice.bind(null, null)} className="p-5">
            <NoticeFields clients={clients} users={users} submitLabel="Add notice" />
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
