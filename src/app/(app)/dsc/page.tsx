import Link from "next/link";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { clientScope } from "@/lib/scope";
import { addDays, formatDate, isoDate, todayIST } from "@/lib/dates";
import { Badge, Card, CardHeader, EmptyState, Field, PageHeader, Stat, Table, Td, Th } from "@/components/ui";
import { ActionForm, SubmitButton, ConfirmButton } from "@/components/form-bits";
import { saveDsc, deleteDsc } from "../registers/actions";

export const metadata = { title: "DSC tracker" };

const CLASS: Record<string, string> = { CLASS_3: "Class 3", DGFT: "DGFT", OTHER: "Other" };

export default async function DscPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const user = await requireUser();
  const scope = await clientScope(user);
  const { edit } = await searchParams;
  const today = todayIST();
  const [dscs, clients] = await Promise.all([
    db.dsc.findMany({ where: { orgId: user.orgId, ...(scope ? { OR: [{ clientId: null }, { clientId: { in: scope } }] } : {}) }, include: { client: true }, orderBy: { expiresOn: "asc" } }),
    db.client.findMany({ where: { orgId: user.orgId, active: true, ...(scope ? { id: { in: scope } } : {}) }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const editing = dscs.find((d) => d.id === edit);
  const daysLeft = (d: Date) => Math.round((d.getTime() - today.getTime()) / 86400000);
  const expired = dscs.filter((d) => d.expiresOn < today).length;
  const soon = dscs.filter((d) => d.expiresOn >= today && d.expiresOn <= addDays(today, 30)).length;

  return (
    <>
      <PageHeader title="DSC tracker" subtitle="Digital signature certificates of clients and directors. Renew before they expire — a lapsed DSC blocks ROC and income-tax filings." />
      <div className="stagger focus-group mb-6 grid grid-cols-3 gap-4">
        <Stat label="Expired" value={expired} tone={expired ? "red" : undefined} />
        <Stat label="Expiring in 30 days" value={soon} tone={soon ? "amber" : undefined} />
        <Stat label="Total tracked" value={dscs.length} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <Card>
          {dscs.length === 0 ? (
            <EmptyState title="No DSCs tracked yet">Add each director&apos;s or client&apos;s DSC with its expiry date.</EmptyState>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Holder</Th>
                  <Th>Client</Th>
                  <Th>Class</Th>
                  <Th>Custody</Th>
                  <Th>Expires</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {dscs.map((d) => {
                  const left = daysLeft(d.expiresOn);
                  return (
                    <tr key={d.id} className="hover:bg-canvas/50">
                      <Td>
                        <span className="font-medium">{d.holderName}</span>
                        {d.holderPan && <span className="ml-2 font-mono text-xs text-muted">{d.holderPan}</span>}
                        {d.notes && <p className="text-xs text-muted">{d.notes}</p>}
                      </Td>
                      <Td className="text-sm">{d.client ? <Link href={`/clients/${d.client.id}`} className="hover:underline">{d.client.name}</Link> : "—"}</Td>
                      <Td className="text-xs">{CLASS[d.dscClass] ?? d.dscClass}</Td>
                      <Td className="text-xs">{d.custody === "FIRM" ? "With firm" : "With client"}</Td>
                      <Td>
                        <span className="text-sm">{formatDate(d.expiresOn)}</span>{" "}
                        {left < 0 ? <Badge tone="red">Expired</Badge> : left <= 30 ? <Badge tone="amber">{left} days</Badge> : <Badge tone="green">{left} days</Badge>}
                      </Td>
                      <Td className="text-right whitespace-nowrap">
                        <Link href={`?edit=${d.id}`} className="mr-3 text-xs font-medium text-brand-700 hover:underline">
                          Edit
                        </Link>
                        {canManage(user) && (
                          <form action={deleteDsc.bind(null, d.id)} className="inline">
                            <ConfirmButton message={`Remove the DSC of ${d.holderName}?`} className="text-xs text-muted hover:text-red-700">
                              Remove
                            </ConfirmButton>
                          </form>
                        )}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card>
        <Card className="self-start">
          <CardHeader title={editing ? `Edit DSC — ${editing.holderName}` : "Add DSC"} action={editing && <Link href="/dsc" className="text-xs text-muted hover:text-ink">Cancel</Link>} />
          <ActionForm key={editing?.id ?? "new"} action={saveDsc.bind(null, editing?.id ?? null)} resetOnSuccess={!editing} className="space-y-3 p-4">
            <Field label="Holder name">
              <input name="holderName" required defaultValue={editing?.holderName} placeholder="e.g. Suresh Patil (Director)" className="field" />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Holder PAN">
                <input name="holderPan" defaultValue={editing?.holderPan ?? ""} maxLength={10} className="field font-mono uppercase" />
              </Field>
              <Field label="Class">
                <select name="dscClass" defaultValue={editing?.dscClass ?? "CLASS_3"} className="field">
                  {Object.entries(CLASS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Client">
              <select name="clientId" defaultValue={editing?.clientId ?? ""} className="field">
                <option value="">—</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Valid from">
                <input type="date" name="validFrom" defaultValue={isoDate(editing?.validFrom)} className="field" />
              </Field>
              <Field label="Expires on">
                <input type="date" name="expiresOn" required defaultValue={isoDate(editing?.expiresOn)} className="field" />
              </Field>
              <Field label="Issuer">
                <input name="issuer" defaultValue={editing?.issuer ?? ""} placeholder="e.g. eMudhra" className="field" />
              </Field>
              <Field label="Token custody">
                <select name="custody" defaultValue={editing?.custody ?? "FIRM"} className="field">
                  <option value="FIRM">With firm</option>
                  <option value="CLIENT">With client</option>
                </select>
              </Field>
            </div>
            <Field label="Notes">
              <input name="notes" defaultValue={editing?.notes ?? ""} className="field" />
            </Field>
            <SubmitButton className="w-full">{editing ? "Save changes" : "Add DSC"}</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
