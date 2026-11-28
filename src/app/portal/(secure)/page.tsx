import Link from "next/link";
import { db } from "@/lib/db";
import { requirePortalUser } from "@/lib/portal";
import { formatDate, todayIST } from "@/lib/dates";
import { formatINR } from "@/lib/gst";
import { Badge, Card, CardHeader, EmptyState, Stat } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/form-bits";
import { portalUpload } from "../actions";

export const metadata = { title: "Client portal" };

/* What a client sees: plain-language status, never internal notes, reviewers or fees. */
const CLIENT_STATUS: Record<string, { label: string; tone: "gray" | "amber" | "blue" | "green" }> = {
  NOT_STARTED: { label: "Scheduled", tone: "gray" },
  DOCS_PENDING: { label: "Waiting for your documents", tone: "amber" },
  IN_PROGRESS: { label: "In progress", tone: "blue" },
  UNDER_REVIEW: { label: "In progress", tone: "blue" },
  FILED: { label: "Filed", tone: "green" },
};

export default async function PortalHome() {
  const cu = await requirePortalUser();
  const today = todayIST();
  const fyStart = new Date(Date.UTC(today.getUTCMonth() >= 3 ? today.getUTCFullYear() : today.getUTCFullYear() - 1, 3, 1));

  const [requests, tasks, invoices] = await Promise.all([
    db.documentRequest.findMany({
      where: { clientId: cu.clientId, orgId: cu.orgId, status: "PENDING" },
      include: { task: { select: { periodLabel: true, dueDate: true, complianceType: { select: { name: true } } } } },
      orderBy: { requestedAt: "asc" },
    }),
    db.complianceTask.findMany({
      where: { clientId: cu.clientId, orgId: cu.orgId, OR: [{ dueDate: { gte: fyStart } }, { status: { not: "FILED" } }] },
      select: { id: true, status: true, periodLabel: true, dueDate: true, arn: true, filedAt: true, complianceType: { select: { name: true } } },
      orderBy: { dueDate: "desc" },
      take: 40,
    }),
    db.invoice.findMany({
      where: { clientId: cu.clientId, orgId: cu.orgId, docType: { in: ["INVOICE", "CREDIT_NOTE"] }, status: { notIn: ["DRAFT", "CANCELLED"] } },
      select: { id: true, number: true, docType: true, issueDate: true, dueDate: true, total: true, amountPaid: true, status: true },
      orderBy: { issueDate: "desc" },
      take: 24,
    }),
  ]);
  const outstanding = invoices.filter((i) => i.docType === "INVOICE").reduce((s, i) => s + (i.total - i.amountPaid), 0);
  const upcoming = tasks.filter((t) => t.status !== "FILED" && t.dueDate >= today).length;

  return (
    <>
      <h1 className="text-[1.75rem] font-extrabold tracking-tight">Hello, {cu.name.split(" ")[0]}</h1>
      <p className="mt-1 text-[15px] font-medium text-muted">Here&apos;s where your filings with {cu.org.name} stand.</p>

      <div className="stagger mt-6 mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Documents we need" value={requests.length} tone={requests.length ? "red" : undefined} />
        <Stat label="Filings coming up" value={upcoming} />
        <Stat label="Amount due" value={formatINR(outstanding)} />
      </div>

      <div className="space-y-5">
        <Card>
          <CardHeader title="Documents we need from you" subtitle="Upload each one here — your CA is notified straight away. PDF, image, Excel, CSV or ZIP up to 4 MB." />
          {requests.length === 0 ? (
            <EmptyState title="Nothing pending">Thank you — we have everything we need for now.</EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {requests.map((r) => (
                <li key={r.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-[15px] font-bold">{r.title}</p>
                    {r.task && (
                      <p className="text-[13px] font-medium text-muted">
                        For {r.task.complianceType.name} · {r.task.periodLabel} · due {formatDate(r.task.dueDate)}
                      </p>
                    )}
                  </div>
                  <ActionForm action={portalUpload.bind(null, r.id)} className="mt-2 flex flex-wrap items-center gap-2">
                    <input type="file" name="file" required className="min-w-0 text-sm file:mr-3 file:rounded-full file:border file:border-line file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-bold" />
                    <SubmitButton size="sm" pendingText="Uploading…">
                      Upload
                    </SubmitButton>
                  </ActionForm>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Your filings" subtitle="This financial year, plus anything still open." />
          {tasks.length === 0 ? (
            <EmptyState title="No filings yet" />
          ) : (
            <ul className="divide-y divide-line">
              {tasks.map((t) => {
                const s = CLIENT_STATUS[t.status];
                return (
                  <li key={t.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                    <span className="min-w-0 flex-1 font-bold">
                      {t.complianceType.name} <span className="font-medium text-muted">· {t.periodLabel}</span>
                    </span>
                    <span className="text-[13px] text-muted">{t.status === "FILED" ? `filed ${formatDate(t.filedAt)}` : `due ${formatDate(t.dueDate)}`}</span>
                    {t.status === "FILED" && t.arn && <span className="font-mono text-xs text-muted">ARN {t.arn}</span>}
                    <Badge tone={s.tone}>{s.label}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Invoices" />
          {invoices.length === 0 ? (
            <EmptyState title="No invoices yet" />
          ) : (
            <ul className="divide-y divide-line">
              {invoices.map((i) => {
                const balance = i.docType === "INVOICE" ? i.total - i.amountPaid : 0;
                return (
                  <li key={i.id}>
                    <Link href={`/portal/invoices/${i.id}`} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm hover:bg-[var(--n-50)]">
                      <span className="font-mono font-bold">{i.number}</span>
                      <span className="text-muted">{i.docType === "CREDIT_NOTE" ? "Credit note" : "Tax invoice"} · {formatDate(i.issueDate)}</span>
                      <span className="ml-auto font-bold tabular-nums">{formatINR(i.total)}</span>
                      {i.docType === "INVOICE" &&
                        (balance > 0.005 ? <Badge tone={i.dueDate && i.dueDate < today ? "red" : "amber"}>{formatINR(balance)} due</Badge> : <Badge tone="green">Paid</Badge>)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
