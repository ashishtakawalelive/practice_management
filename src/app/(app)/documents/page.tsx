import Link from "next/link";
import { clientScope } from "@/lib/scope";
import { CheckCircle2, Mail, MessageCircle } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, relativeTime, todayIST } from "@/lib/dates";
import { Card, EmptyState, PageHeader, Stat, buttonClass, cn } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/form-bits";
import { setDocumentStatus, addDocumentRequest } from "../compliance/actions";

export const metadata = { title: "Pending documents" };

export default async function DocumentsPage() {
  const user = await requireUser();
  const scope = await clientScope(user);
  const today = todayIST();
  const [pending, receivedRecent, clients] = await Promise.all([
    db.documentRequest.findMany({
      where: { orgId: user.orgId, ...(scope ? { clientId: { in: scope } } : {}), status: "PENDING" },
      include: { client: true, task: { include: { complianceType: true } } },
      orderBy: { requestedAt: "asc" },
    }),
    db.documentRequest.count({ where: { orgId: user.orgId, status: "RECEIVED", receivedAt: { gte: new Date(Date.now() - 7 * 86400000) } } }),
    db.client.findMany({ where: { orgId: user.orgId, active: true, ...(scope ? { id: { in: scope } } : {}) }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  const byClient = new Map<string, { client: (typeof pending)[number]["client"]; docs: typeof pending }>();
  for (const d of pending) {
    const g = byClient.get(d.clientId) ?? { client: d.client, docs: [] };
    g.docs.push(d);
    byClient.set(d.clientId, g);
  }
  const groups = [...byClient.values()].sort((a, b) => a.docs[0].requestedAt.getTime() - b.docs[0].requestedAt.getTime());
  const days = (d: Date) => Math.floor((today.getTime() - d.getTime()) / 86400000);
  const blocking = pending.filter((d) => d.task && d.task.dueDate.getTime() - today.getTime() < 5 * 86400000).length;

  return (
    <>
      <PageHeader title="Pending documents" subtitle="What's still waiting on clients. Most delays come from here — chase it in one click." />
      <div className="stagger focus-group mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Documents pending" value={pending.length} tone={pending.length ? "amber" : undefined} />
        <Stat label="Clients waiting on" value={groups.length} />
        <Stat label="Blocking a filing due ≤ 5 days" value={blocking} tone={blocking ? "red" : undefined} />
        <Stat label="Received this week" value={receivedRecent} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="stagger space-y-4">
          {groups.length === 0 && (
            <Card>
              <EmptyState title="Nothing pending">Every requested document has been received.</EmptyState>
            </Card>
          )}
          {groups.map(({ client, docs }) => (
            <Card key={client.id}>
              <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
                <div className="min-w-0 flex-1">
                  <Link href={`/clients/${client.id}`} className="text-sm font-semibold hover:text-brand-700">
                    {client.name}
                  </Link>
                  <p className="text-xs text-muted">
                    {docs.length} pending · oldest {days(docs[0].requestedAt)} days
                    {client.phone ? ` · ${client.phone}` : " · no phone on file"}
                  </p>
                </div>
                <a href={`/documents/remind?client=${client.id}&via=whatsapp`} target="_blank" className={buttonClass("secondary", "sm", "group")}>
                  <MessageCircle className="send-icon h-3.5 w-3.5 text-emerald-600" /> WhatsApp all
                </a>
                <a href={`/documents/remind?client=${client.id}&via=email`} className={buttonClass("secondary", "sm", "group")}>
                  <Mail className="send-icon h-3.5 w-3.5" /> Email all
                </a>
              </div>
              <ul className="stagger divide-y divide-line">
                {docs.map((d) => {
                  const urgent = d.task && d.task.dueDate.getTime() - today.getTime() < 5 * 86400000;
                  return (
                    <li key={d.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                      <form action={setDocumentStatus.bind(null, d.id, true)}>
                        <button title="Mark received" className="flex h-5 w-5 items-center justify-center rounded border border-slate-300 text-transparent hover:border-emerald-500 hover:text-emerald-500">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                      </form>
                      <span className="flex-1">{d.title}</span>
                      {d.task && (
                        <Link href={`/compliance/tasks/${d.task.id}`} className={cn("text-xs hover:underline", urgent ? "font-medium text-red-600" : "text-muted")}>
                          {d.task.complianceType.name} {d.task.periodLabel} · due {formatDate(d.task.dueDate)}
                        </Link>
                      )}
                      <span className="w-32 text-right text-xs text-muted">{d.reminderCount ? `reminded ${d.reminderCount}× · ${relativeTime(d.lastReminderAt!)}` : "not reminded"}</span>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ))}
        </div>

        <Card className="self-start p-4">
          <p className="mb-2 text-sm font-semibold">Request documents</p>
          <p className="mb-3 text-xs text-muted">For anything not tied to a specific filing. One document per line.</p>
          <ClientRequestForm clients={clients} />
        </Card>
      </div>
    </>
  );
}

function ClientRequestForm({ clients }: { clients: { id: string; name: string }[] }) {
  return (
    <div className="space-y-2">
      {clients.map((c) => (
        <details key={c.id} className="rounded-md border border-line">
          <summary className="cursor-pointer px-3 py-1.5 text-sm">{c.name}</summary>
          <ActionForm action={addDocumentRequest.bind(null, c.id, null)} resetOnSuccess className="space-y-2 border-t border-line p-2">
            <textarea name="title" rows={2} placeholder={"Bank statement Apr–Sep\nForm 16"} className="field text-xs" />
            <SubmitButton size="sm" variant="secondary" className="w-full">
              Add request
            </SubmitButton>
          </ActionForm>
        </details>
      ))}
    </div>
  );
}
