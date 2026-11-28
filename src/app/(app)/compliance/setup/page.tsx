import Link from "next/link";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { COMPLIANCE_CATEGORIES, FREQUENCIES, ensureComplianceTypes, recentPeriods, dueDateFor } from "@/lib/compliance";
import { formatDate, todayIST } from "@/lib/dates";
import { formatINR } from "@/lib/gst";
import { Badge, Card, CardHeader, Field, PageHeader } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/form-bits";
import { saveComplianceType, setComplianceTypeActive, addDueDateOverride, deleteDueDateOverride } from "../actions";

export const metadata = { title: "Compliance setup" };

function ruleText(t: { frequency: string; dueDay: number; dueMonthOffset: number }) {
  const per = t.frequency === "MONTHLY" ? "month" : t.frequency === "QUARTERLY" ? "quarter" : "financial year";
  if (t.dueMonthOffset === 0) return `${t.dueDay}th of the ${per}'s last month`;
  return `${t.dueDay}th, ${t.dueMonthOffset} month${t.dueMonthOffset > 1 ? "s" : ""} after the ${per} ends`;
}

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const user = await requireUser();
  if (!canManage(user)) return <p className="text-sm text-muted">Only managers can change compliance setup.</p>;
  await ensureComplianceTypes(user.orgId);
  const { edit } = await searchParams;
  const today = todayIST();

  const types = await db.complianceType.findMany({
    where: { orgId: user.orgId },
    include: { overrides: { orderBy: { period: "desc" } }, _count: { select: { clients: { where: { active: true } } } } },
    orderBy: { position: "asc" },
  });
  const editing = types.find((t) => t.id === edit);

  return (
    <>
      <PageHeader
        breadcrumb={
          <Link href="/compliance" className="hover:underline">
            Filing status
          </Link>
        }
        title="Compliance setup"
        subtitle="Due-date rules are configuration, not code. When the government extends a deadline, add an extension for that period — existing tasks move automatically."
      />
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="space-y-3">
          {types.map((t) => {
            const periods = recentPeriods(t.frequency, today, 8);
            return (
              <Card key={t.id} className={t.active ? "" : "opacity-60"}>
                <div className="flex flex-wrap items-start gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold">{t.name}</h2>
                      <Badge>{COMPLIANCE_CATEGORIES[t.category]}</Badge>
                      <Badge tone="blue">{FREQUENCIES[t.frequency]}</Badge>
                      {!t.active && <Badge tone="amber">Inactive</Badge>}
                      <span className="font-mono text-[11.5px] text-muted">{t.code}</span>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      Due: {ruleText(t)} · Default fee {t.defaultFee ? formatINR(t.defaultFee) : "—"} · {t._count.clients} client{t._count.clients === 1 ? "" : "s"}
                    </p>
                    {t.documents && <p className="mt-1 text-xs text-muted">Documents: {t.documents.split("\n").join(" · ")}</p>}
                    {t.checklist && <p className="mt-1 text-xs text-muted">Checklist: {t.checklist.split("\n").length} steps</p>}
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <Link href={`?edit=${t.id}`} className="font-medium text-brand-700 hover:underline">
                      Edit
                    </Link>
                    <form action={setComplianceTypeActive.bind(null, t.id, !t.active)}>
                      <button className="text-muted hover:text-ink">{t.active ? "Deactivate" : "Activate"}</button>
                    </form>
                  </div>
                </div>
                <div className="border-t border-line bg-canvas/40 px-4 py-2.5">
                  {t.overrides.length > 0 && (
                    <ul className="mb-2 space-y-1">
                      {t.overrides.map((o) => (
                        <li key={o.id} className="flex items-center gap-2 text-xs">
                          <Badge tone="violet">Extended</Badge>
                          <span className="font-mono">{o.period}</span> → <strong>{formatDate(o.dueDate)}</strong>
                          {o.note && <span className="text-muted">· {o.note}</span>}
                          <form action={deleteDueDateOverride.bind(null, o.id)} className="ml-auto">
                            <button className="text-muted hover:text-red-700">Remove</button>
                          </form>
                        </li>
                      ))}
                    </ul>
                  )}
                  <ActionForm action={addDueDateOverride.bind(null, t.id)} resetOnSuccess className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted">Deadline extension:</span>
                    <select name="period" className="field h-7 w-auto py-0.5 text-xs">
                      {periods.map((p) => (
                        <option key={p.key} value={p.key}>
                          {p.label} (normally {formatDate(dueDateFor({ ...t, overrides: [] }, p))})
                        </option>
                      ))}
                    </select>
                    <input type="date" name="dueDate" className="field h-7 w-36 py-0.5 text-xs" />
                    <input name="note" placeholder="Notification / reason" className="field h-7 w-44 py-0.5 text-xs" />
                    <SubmitButton size="sm" variant="secondary" className="h-7">
                      Extend
                    </SubmitButton>
                  </ActionForm>
                </div>
              </Card>
            );
          })}
        </div>

        <Card className="self-start">
          <CardHeader title={editing ? `Edit ${editing.name}` : "Add a compliance"} action={editing && <Link href="/compliance/setup" className="text-xs text-muted hover:text-ink">Cancel</Link>} />
          <ActionForm key={editing?.id ?? "new"} action={saveComplianceType.bind(null, editing?.id ?? null)} resetOnSuccess={!editing} className="space-y-3 p-4">
            <div className="grid grid-cols-[1fr_120px] gap-2">
              <Field label="Name">
                <input name="name" required defaultValue={editing?.name} placeholder="e.g. PT return" className="field" />
              </Field>
              <Field label="Code">
                <input name="code" required defaultValue={editing?.code} placeholder="PT_RETURN" className="field font-mono uppercase" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Category">
                <select name="category" defaultValue={editing?.category ?? "OTHER"} className="field">
                  {Object.entries(COMPLIANCE_CATEGORIES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Frequency">
                <select name="frequency" defaultValue={editing?.frequency ?? "MONTHLY"} className="field">
                  {Object.entries(FREQUENCIES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Due day of month">
                <input name="dueDay" type="number" min={1} max={31} required defaultValue={editing?.dueDay ?? 20} className="field" />
              </Field>
              <Field label="Months after period" hint="0 = same month">
                <input name="dueMonthOffset" type="number" min={0} max={12} required defaultValue={editing?.dueMonthOffset ?? 1} className="field" />
              </Field>
            </div>
            <Field label="Default fee per period (₹)">
              <input name="defaultFee" type="number" min={0} step="0.01" defaultValue={editing?.defaultFee ?? ""} className="field" />
            </Field>
            <Field label="Default documents" hint="One per line. Requested from the client on every new task.">
              <textarea name="documents" rows={4} defaultValue={editing?.documents ?? ""} className="field" />
            </Field>
            <Field label="Work checklist" hint="One step per line. Every new task gets these steps; review is blocked until all are ticked.">
              <textarea name="checklist" rows={4} defaultValue={editing?.checklist ?? ""} className="field" />
            </Field>
            <Field label="Description">
              <input name="description" defaultValue={editing?.description ?? ""} className="field" />
            </Field>
            <SubmitButton className="w-full">{editing ? "Save changes" : "Add compliance"}</SubmitButton>
            <p className="text-[12px] text-muted">
              Quarters and years follow the Indian financial year (Apr–Mar). Example: GSTR-3B is Monthly, day 20, 1 month after → October&apos;s return is due 20 November.
            </p>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
