import Link from "next/link";
import { assertClientVisible, clientScope } from "@/lib/scope";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { ensureComplianceTypes, FREQUENCIES } from "@/lib/compliance";
import { TaskStatusBadge } from "@/components/compliance-bits";
import { saveClientCompliances } from "../../compliance/actions";
import { billCompletedTasks } from "../../invoices/actions";
import { DOC_TYPE_LABEL, ENTITY_TYPES } from "@/lib/constants";
import { formatDate, todayIST } from "@/lib/dates";
import { formatINR } from "@/lib/gst";
import { Card, CardHeader, LinkButton, PageHeader, Stat, Table, Td, Th, Badge, EmptyState } from "@/components/ui";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/form-bits";
import { InvoiceStatusBadge } from "../../invoices/status";
import { ClientFields } from "../client-form";
import { updateClient, setClientActive, uploadClientFile, addPortalUser, setPortalUserActive } from "../actions";
import { deleteAttachment } from "../../compliance/actions";
import { CLIENT_DOC_CATEGORIES } from "@/lib/constants";

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const scope = await clientScope(user);
  const client = await db.client.findFirst({
    where: { id, orgId: user.orgId },
    include: {
      projects: { include: { issues: { select: { status: { select: { category: true } } } } } },
      invoices: { orderBy: { issueDate: "desc" } },
    },
  });
  if (!client) notFound();
  assertClientVisible(scope, client.id);
  await ensureComplianceTypes(user.orgId);
  const [users, types, links, tasks, unbilled, dscs, files, notices, portalUsers] = await Promise.all([
    db.user.findMany({ where: { orgId: user.orgId, active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.complianceType.findMany({ where: { orgId: user.orgId, active: true }, orderBy: { position: "asc" } }),
    db.clientCompliance.findMany({ where: { clientId: client.id } }),
    db.complianceTask.findMany({ where: { clientId: client.id }, include: { complianceType: true, preparer: true }, orderBy: { dueDate: "desc" }, take: 12 }),
    db.complianceTask.findMany({ where: { clientId: client.id, status: "FILED", invoiceId: null }, include: { complianceType: true }, orderBy: { dueDate: "asc" } }),
    db.dsc.findMany({ where: { clientId: client.id }, orderBy: { expiresOn: "asc" } }),
    db.attachment.findMany({
      where: { clientId: client.id },
      select: { id: true, fileName: true, size: true, category: true, expiresOn: true, createdAt: true, uploadedBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    db.notice.findMany({ where: { clientId: client.id, status: { not: "CLOSED" } }, orderBy: { responseDue: "asc" } }),
    db.clientUser.findMany({ where: { clientId: client.id }, orderBy: { createdAt: "asc" } }),
  ]);
  const manager = canManage(user);
  const today = todayIST();
  const linkFor = (typeId: string) => links.find((l) => l.complianceTypeId === typeId);
  const billable = unbilled.filter((t) => (t.fee ?? 0) > 0);

  const billed = client.invoices.filter((i) => i.docType === "INVOICE" && !["DRAFT", "CANCELLED"].includes(i.status));
  const totalBilled = billed.reduce((s, i) => s + i.total, 0);
  const received = billed.reduce((s, i) => s + i.amountPaid, 0);

  return (
    <>
      <PageHeader
        breadcrumb={
          <Link href="/clients" className="hover:underline">
            Clients
          </Link>
        }
        title={client.name}
        subtitle={
          <>
            {ENTITY_TYPES[client.entityType]}
            {client.gstin && <> · GSTIN <span className="font-mono">{client.gstin}</span></>}
            {client.state && <> · {client.state}</>}
            {!client.active && <Badge tone="amber" className="ml-2">Inactive</Badge>}
          </>
        }
        actions={
          <>
            <LinkButton href={`/invoices/new?client=${client.id}`}>New invoice</LinkButton>
            <LinkButton href={`/invoices/new?client=${client.id}&type=QUOTATION`} variant="secondary">
              New quotation
            </LinkButton>
          </>
        }
      />
      <div className="stagger focus-group mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Total billed" value={formatINR(totalBilled)} />
        <Stat label="Received" value={formatINR(received)} />
        <Stat label="Outstanding" value={formatINR(totalBilled - received)} tone={totalBilled - received > 0 ? "amber" : undefined} />
        <Stat label="Projects" value={client.projects.length} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_400px]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Applicable compliances" subtitle="Ticked compliances get a task every period, with this preparer, reviewer and fee." />
            {manager ? (
              <ActionForm action={saveClientCompliances.bind(null, client.id)}>
                <Table>
                  <thead>
                    <tr>
                      <Th className="w-8" />
                      <Th>Compliance</Th>
                      <Th>Preparer</Th>
                      <Th>Reviewer</Th>
                      <Th>Fee / period (₹)</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {types.map((t) => {
                      const l = linkFor(t.id);
                      return (
                        <tr key={t.id}>
                          <Td>
                            <input type="checkbox" name={`on_${t.id}`} defaultChecked={!!l?.active} className="h-4 w-4 accent-brand-600" />
                          </Td>
                          <Td>
                            <span className="text-sm font-medium">{t.name}</span> <span className="text-xs text-muted">{FREQUENCIES[t.frequency]}</span>
                          </Td>
                          <Td>
                            <select name={`prep_${t.id}`} defaultValue={l?.preparerId ?? ""} className="field h-8 py-1 text-xs">
                              <option value="">—</option>
                              {users.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.name}
                                </option>
                              ))}
                            </select>
                          </Td>
                          <Td>
                            <select name={`rev_${t.id}`} defaultValue={l?.reviewerId ?? ""} className="field h-8 py-1 text-xs">
                              <option value="">—</option>
                              {users.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.name}
                                </option>
                              ))}
                            </select>
                          </Td>
                          <Td>
                            <input name={`fee_${t.id}`} type="number" min={0} step="0.01" defaultValue={l?.fee ?? ""} placeholder={t.defaultFee ? String(t.defaultFee) : ""} className="field h-8 w-28 py-1 text-xs" />
                          </Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <p className="text-xs text-muted">An empty fee uses the compliance default. New tasks appear on the next generation (button on Filing status, or the daily job).</p>
                  <SubmitButton size="sm">Save compliances</SubmitButton>
                </div>
              </ActionForm>
            ) : (
              <ul className="flex flex-wrap gap-1.5 p-4">
                {links.filter((l) => l.active).length === 0 && <li className="text-sm text-muted">None set up yet.</li>}
                {links
                  .filter((l) => l.active)
                  .map((l) => (
                    <li key={l.id}>
                      <Badge tone="brand">{types.find((t) => t.id === l.complianceTypeId)?.name}</Badge>
                    </li>
                  ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Recent filings" />
            {tasks.length === 0 ? (
              <p className="px-4 py-4 text-sm text-muted">No compliance tasks yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {tasks.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                    <Link href={`/compliance/tasks/${t.id}`} className="flex-1 hover:text-brand-700">
                      {t.complianceType.name} <span className="text-muted">· {t.periodLabel}</span>
                    </Link>
                    <span className="text-xs text-muted">due {formatDate(t.dueDate)}</span>
                    <TaskStatusBadge status={t.status} overdue={t.status !== "FILED" && t.dueDate < today} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title={`Documents & KYC · ${files.length}`} subtitle="Engagement letter, PAN, Aadhaar and other KYC. Set an expiry to be warned." />
            <ul className="divide-y divide-line">
              {files.length === 0 && <li className="px-5 py-4 text-sm text-muted">No documents yet. Start with the engagement letter.</li>}
              {files.map((f) => {
                const expired = f.expiresOn && f.expiresOn < today;
                const soon = f.expiresOn && !expired && f.expiresOn.getTime() - today.getTime() < 30 * 86400000;
                return (
                  <li key={f.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                    <Badge>{CLIENT_DOC_CATEGORIES[f.category ?? "OTHER"] ?? "Other"}</Badge>
                    <a href={`/files/${f.id}`} target="_blank" className="flex-1 truncate font-semibold hover:underline">
                      {f.fileName}
                    </a>
                    {f.expiresOn && (expired ? <Badge tone="red">Expired {formatDate(f.expiresOn)}</Badge> : <Badge tone={soon ? "amber" : "gray"}>Valid till {formatDate(f.expiresOn)}</Badge>)}
                    <form action={deleteAttachment.bind(null, f.id)}>
                      <ConfirmButton message={`Delete ${f.fileName}?`} className="text-xs font-bold text-muted hover:text-red-700">
                        Delete
                      </ConfirmButton>
                    </form>
                  </li>
                );
              })}
            </ul>
            <ActionForm action={uploadClientFile.bind(null, client.id)} resetOnSuccess className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
              <select name="category" className="field h-9 w-auto py-1 text-sm">
                {Object.entries(CLIENT_DOC_CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <input type="date" name="expiresOn" title="Expiry (optional)" className="field h-9 w-40 py-1 text-sm" />
              <input type="file" name="file" required accept=".pdf,.png,.jpg,.jpeg,.webp" className="min-w-0 text-sm file:mr-2 file:rounded-full file:border file:border-line file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-bold" />
              <SubmitButton size="sm" variant="secondary" pendingText="Uploading…">
                Upload
              </SubmitButton>
            </ActionForm>
          </Card>

          {manager && (
            <Card>
              <CardHeader
                title="Client portal access"
                subtitle="Client contacts sign in at /portal to see their filings, upload requested documents and view invoices. They never see internal notes, fees or other clients."
              />
              <ul className="divide-y divide-line">
                {portalUsers.length === 0 && <li className="px-5 py-3 text-sm text-muted">No one from this client has portal access yet.</li>}
                {portalUsers.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5 text-sm">
                    <span className="font-bold">{p.name}</span>
                    <span className="text-muted">{p.email}</span>
                    <span className="text-xs text-muted">{p.lastLoginAt ? `last signed in ${formatDate(p.lastLoginAt)}` : "never signed in"}</span>
                    {!p.active && <Badge tone="red">Access revoked</Badge>}
                    <form action={setPortalUserActive.bind(null, p.id, !p.active)} className="ml-auto">
                      <ConfirmButton message={p.active ? `Revoke portal access for ${p.email}?` : `Restore portal access for ${p.email}?`} className="text-xs font-bold text-muted hover:text-ink">
                        {p.active ? "Revoke" : "Restore"}
                      </ConfirmButton>
                    </form>
                  </li>
                ))}
              </ul>
              <ActionForm action={addPortalUser.bind(null, client.id)} resetOnSuccess className="grid gap-2 border-t border-line px-5 py-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
                <input name="name" required placeholder="Contact name" defaultValue={portalUsers.length ? "" : client.contactPerson ?? ""} className="field h-9 py-1" />
                <input name="email" type="email" required placeholder="Email" defaultValue={portalUsers.length ? "" : client.email ?? ""} className="field h-9 py-1" />
                <input name="password" required minLength={8} placeholder="Temporary password" autoComplete="off" className="field h-9 py-1" />
                <SubmitButton size="sm">Give access</SubmitButton>
              </ActionForm>
            </Card>
          )}

          {notices.length > 0 && (
            <Card>
              <CardHeader title={`Open notices · ${notices.length}`} action={<Link href="/notices" className="text-sm font-bold hover:underline">All notices</Link>} />
              <ul className="divide-y divide-line">
                {notices.map((n) => (
                  <li key={n.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                    <Link href={`/notices/${n.id}`} className="flex-1 font-semibold hover:underline">
                      {n.noticeType} {n.period && <span className="text-muted">· {n.period}</span>}
                    </Link>
                    <span className={n.responseDue && n.responseDue < today ? "font-bold text-red-700" : "text-muted"}>reply by {formatDate(n.responseDue)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card id="billing">
            <CardHeader
              title={`Filed, not yet billed · ${unbilled.length}`}
              action={
                billable.length > 0 && (
                  <form action={billCompletedTasks.bind(null, client.id)}>
                    <SubmitButton size="sm" pendingText="Creating…">
                      Create invoice ({formatINR(billable.reduce((s, t) => s + (t.fee ?? 0), 0))} + GST)
                    </SubmitButton>
                  </form>
                )
              }
            />
            {unbilled.length === 0 ? (
              <p className="px-4 py-4 text-sm text-muted">Nothing to bill. Filed tasks with a fee show up here.</p>
            ) : (
              <ul className="divide-y divide-line">
                {unbilled.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                    <Link href={`/compliance/tasks/${t.id}`} className="flex-1 hover:text-brand-700">
                      {t.complianceType.name} · {t.periodLabel}
                    </Link>
                    <span className="tabular-nums">{t.fee ? formatINR(t.fee) : <span className="text-xs text-amber-700">no fee set</span>}</span>
                  </li>
                ))}
              </ul>
            )}
            {client.retainerFee ? <p className="border-t border-line px-4 py-2 text-xs text-muted">Monthly retainer {formatINR(client.retainerFee)} — billed from Invoices → Create retainer invoices.</p> : null}
          </Card>

          {dscs.length > 0 && (
            <Card>
              <CardHeader title="Digital signatures" action={<Link href="/dsc" className="text-xs font-medium text-brand-700 hover:underline">DSC tracker</Link>} />
              <ul className="divide-y divide-line">
                {dscs.map((d) => {
                  const left = Math.round((d.expiresOn.getTime() - today.getTime()) / 86400000);
                  return (
                    <li key={d.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                      <span className="flex-1">{d.holderName}</span>
                      <span className="text-xs text-muted">expires {formatDate(d.expiresOn)}</span>
                      {left < 0 ? <Badge tone="red">Expired</Badge> : left <= 30 ? <Badge tone="amber">{left} days</Badge> : <Badge tone="green">OK</Badge>}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          <Card>
            <CardHeader title="Projects" />
            {client.projects.length === 0 ? (
              <EmptyState title="No projects for this client">Create one from the Projects page and pick this client.</EmptyState>
            ) : (
              <ul className="divide-y divide-line">
                {client.projects.map((p) => {
                  const open = p.issues.filter((i) => i.status.category !== "DONE").length;
                  return (
                    <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                      <span className="w-14 font-mono text-xs text-muted">{p.key}</span>
                      <Link href={`/projects/${p.key}/board`} className="flex-1 text-sm hover:text-brand-700">
                        {p.name}
                      </Link>
                      <span className="text-xs text-muted">{open} open</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
          <Card>
            <CardHeader title="Billing documents" />
            {client.invoices.length === 0 ? (
              <EmptyState title="Nothing billed yet" />
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Number</Th>
                    <Th>Type</Th>
                    <Th>Date</Th>
                    <Th>Status</Th>
                    <Th className="text-right">Amount</Th>
                  </tr>
                </thead>
                <tbody>
                  {client.invoices.map((i) => (
                    <tr key={i.id} className="hover:bg-canvas/50">
                      <Td>
                        <Link href={`/invoices/${i.id}`} className="font-mono text-xs font-medium hover:underline">
                          {i.number}
                        </Link>
                      </Td>
                      <Td className="text-xs text-muted">{DOC_TYPE_LABEL[i.docType]}</Td>
                      <Td className="text-sm">{formatDate(i.issueDate)}</Td>
                      <Td>
                        <InvoiceStatusBadge invoice={i} />
                      </Td>
                      <Td className="text-right tabular-nums">{formatINR(i.total)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </div>
        <Card className="self-start">
          <CardHeader
            title="Client details"
            action={
              <form action={setClientActive.bind(null, client.id, !client.active)}>
                <ConfirmButton message={client.active ? "Mark this client inactive?" : "Reactivate this client?"} className="text-xs text-muted hover:text-ink">
                  {client.active ? "Mark inactive" : "Reactivate"}
                </ConfirmButton>
              </form>
            }
          />
          <ActionForm action={updateClient.bind(null, client.id)} className="p-4">
            <ClientFields client={client} users={users} submitLabel="Save changes" />
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
