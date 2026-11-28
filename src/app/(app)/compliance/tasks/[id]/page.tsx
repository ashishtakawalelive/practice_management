import Link from "next/link";
import { assertClientVisible, clientScope } from "@/lib/scope";
import { notFound } from "next/navigation";
import { CheckCircle2, Download, FileText, MessageCircle, Mail, Trash2, Undo2 } from "lucide-react";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { TASK_STATUS_META } from "@/lib/compliance";
import { formatDate, formatDateTime, formatMinutes, isoDate, relativeTime, todayIST } from "@/lib/dates";
import { formatINR } from "@/lib/gst";
import { Avatar, Badge, Card, CardHeader, Field, buttonClass, cn } from "@/components/ui";
import { ActionForm, SubmitButton, ConfirmButton } from "@/components/form-bits";
import { TaskStatusBadge } from "@/components/compliance-bits";
import { FiledBurst } from "@/components/filed-burst";
import {
  setTaskStatus,
  submitForReview,
  sendBack,
  approveAndFile,
  updateTaskDetails,
  uploadAttachment,
  deleteAttachment,
  addDocumentRequest,
  setDocumentStatus,
  deleteDocumentRequest,
  logTaskWork,
  deleteTaskWork,
  toggleChecklistItem,
  addChecklistItem,
  deleteChecklistItem,
} from "../../actions";
import { addUdin } from "../../../registers/actions";

export const metadata = { title: "Compliance task" };

const STEPS = ["NOT_STARTED", "DOCS_PENDING", "IN_PROGRESS", "UNDER_REVIEW", "FILED"];
const UDIN_TYPES: Record<string, string> = { AUDIT_REPORT: "Audit report", TAX_AUDIT: "Tax audit report", GST_AUDIT: "GST audit / reconciliation", CERTIFICATE: "Certificate", OTHER: "Other" };

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const scope = await clientScope(user);
  const task = await db.complianceTask.findFirst({
    where: { id, orgId: user.orgId },
    include: {
      client: true,
      complianceType: true,
      preparer: true,
      reviewer: true,
      filedBy: true,
      invoice: true,
      documents: { orderBy: [{ status: "asc" }, { requestedAt: "asc" }], include: { uploads: { select: { id: true, fileName: true } } } },
      attachments: { select: { id: true, fileName: true, size: true, createdAt: true, uploadedBy: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      workLogs: { include: { user: true }, orderBy: { date: "desc" } },
      udins: { include: { signedBy: true } },
      checklist: { include: { doneBy: { select: { name: true } } }, orderBy: { position: "asc" } },
    },
  });
  if (!task) notFound();
  assertClientVisible(scope, task.clientId);

  const [users, history] = await Promise.all([
    db.user.findMany({ where: { orgId: user.orgId, active: true }, orderBy: { name: "asc" } }),
    db.auditLog.findMany({ where: { orgId: user.orgId, entity: "ComplianceTask", entityId: task.id }, include: { actor: true }, orderBy: { createdAt: "desc" }, take: 30 }),
  ]);

  const manager = canManage(user);
  const today = todayIST();
  const overdue = task.status !== "FILED" && task.dueDate < today;
  const pendingDocs = task.documents.filter((d) => d.status === "PENDING");
  const logged = task.workLogs.reduce((s, w) => s + w.minutes, 0);
  const canApprove = task.status === "UNDER_REVIEW" && (user.id === task.reviewerId || manager) && user.id !== task.preparerId;
  const stepIndex = STEPS.indexOf(task.status);
  const justFiled = task.status === "FILED" && !!task.filedAt && Date.now() - task.filedAt.getTime() < 30_000;

  return (
    <>
      <div className="mb-1 text-xs text-muted">
        <Link href="/compliance" className="hover:underline">
          Filing status
        </Link>{" "}
        /{" "}
        <Link href={`/clients/${task.client.id}`} className="hover:underline">
          {task.client.name}
        </Link>
      </div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {task.complianceType.name} · {task.periodLabel}
          </h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-muted">
            <Link href={`/clients/${task.client.id}`} className="hover:underline">
              {task.client.name}
            </Link>
            {task.client.gstin && <span className="font-mono text-xs">{task.client.gstin}</span>}
            <span>·</span>
            <span className={cn(overdue && "font-semibold text-red-600")}>Due {formatDate(task.dueDate)}</span>
            <TaskStatusBadge status={task.status} overdue={overdue} />
          </p>
        </div>
      </div>

      {/* Progress */}
      <div className="mb-5 grid grid-cols-5 gap-1">
        {STEPS.map((s, i) => (
          <div key={s}>
            <div className={cn("h-1.5 rounded-full", i <= stepIndex ? (task.status === "FILED" ? "bg-emerald-500" : "bg-brand-500") : "bg-slate-200")} />
            <p className={cn("mt-1 text-[12px]", i === stepIndex ? "font-semibold text-ink" : "text-muted")}>{TASK_STATUS_META[s].label}</p>
          </div>
        ))}
      </div>

      {task.reviewNote && task.status !== "FILED" && (
        <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <strong>Sent back by reviewer:</strong> {task.reviewNote}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          {/* Checklist */}
          <Card>
            <CardHeader
              title={`Checklist · ${task.checklist.filter((c) => c.doneAt).length}/${task.checklist.length}`}
              subtitle="Every step must be ticked before the task can go for review."
            />
            {task.checklist.length > 0 && (
              <div className="px-5 pt-3">
                <div className="h-1.5 overflow-hidden rounded-full bg-[var(--n-100)]">
                  <div className="h-full rounded-full bg-ink transition-all" style={{ width: `${(task.checklist.filter((c) => c.doneAt).length / task.checklist.length) * 100}%` }} />
                </div>
              </div>
            )}
            <ul className="divide-y divide-line">
              {task.checklist.length === 0 && <li className="px-5 py-3 text-sm text-muted">No checklist for this task. Add steps below, or set a default list in Compliance setup.</li>}
              {task.checklist.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                  <form action={toggleChecklistItem.bind(null, c.id)}>
                    <button
                      title={c.doneAt ? "Mark not done" : "Mark done"}
                      className={cn("squash flex h-5 w-5 items-center justify-center rounded-md border-2", c.doneAt ? "border-ink bg-ink text-white" : "border-[var(--n-400)] hover:border-ink")}
                    >
                      {c.doneAt && <CheckCircle2 className="h-3.5 w-3.5" />}
                    </button>
                  </form>
                  <span className={cn("flex-1 font-medium", c.doneAt && "text-muted line-through")}>{c.text}</span>
                  {c.doneAt && <span className="text-xs text-muted">{c.doneBy?.name} · {formatDate(c.doneAt)}</span>}
                  <form action={deleteChecklistItem.bind(null, c.id)}>
                    <button className="rounded p-1 text-muted hover:text-red-700" title="Remove step">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
            <ActionForm action={addChecklistItem.bind(null, task.id)} resetOnSuccess className="flex gap-2 border-t border-line px-5 py-2.5">
              <input name="text" placeholder="+ Add a step" className="field h-9 flex-1 py-1" />
              <SubmitButton size="sm" variant="secondary">
                Add
              </SubmitButton>
            </ActionForm>
          </Card>

          {/* Documents */}
          <Card>
            <CardHeader
              title={`Client documents · ${pendingDocs.length} pending`}
              action={
                pendingDocs.length > 0 && (
                  <div className="flex gap-1">
                    <a href={`/documents/remind?client=${task.clientId}&task=${task.id}&via=whatsapp`} target="_blank" className={buttonClass("secondary", "sm", "group")}>
                      <MessageCircle className="send-icon h-3.5 w-3.5 text-emerald-600" /> WhatsApp
                    </a>
                    <a href={`/documents/remind?client=${task.clientId}&task=${task.id}&via=email`} className={buttonClass("secondary", "sm", "group")}>
                      <Mail className="send-icon h-3.5 w-3.5" /> Email
                    </a>
                  </div>
                )
              }
            />
            <ul className="divide-y divide-line">
              {task.documents.length === 0 && <li className="px-4 py-3 text-sm text-muted">No documents requested for this filing.</li>}
              {task.documents.map((d) => (
                <li key={d.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                  <form action={setDocumentStatus.bind(null, d.id, d.status !== "RECEIVED")}>
                    <button title={d.status === "RECEIVED" ? "Mark pending" : "Mark received"} className={cn("flex h-5 w-5 items-center justify-center rounded border", d.status === "RECEIVED" ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 hover:border-brand-500")}>
                      {d.status === "RECEIVED" && <CheckCircle2 className="h-3.5 w-3.5" />}
                    </button>
                  </form>
                  <span className={cn("flex-1", d.status === "RECEIVED" && "text-muted line-through")}>{d.title}</span>
                  {d.uploads.map((u) => (
                    <a key={u.id} href={`/files/${u.id}`} target="_blank" className="rounded-full bg-[var(--n-100)] px-2 py-0.5 text-xs font-bold hover:bg-[var(--n-200)]" title="Uploaded by the client through the portal">
                      ↓ {u.fileName.length > 24 ? u.fileName.slice(0, 22) + "…" : u.fileName}
                    </a>
                  ))}
                  <span className="text-xs text-muted">
                    {d.status === "RECEIVED" ? `received ${formatDate(d.receivedAt)}` : d.reminderCount ? `reminded ${d.reminderCount}× · ${relativeTime(d.lastReminderAt!)}` : `asked ${relativeTime(d.requestedAt)}`}
                  </span>
                  <form action={deleteDocumentRequest.bind(null, d.id)}>
                    <button className="rounded p-1 text-muted hover:text-red-700" title="Remove">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
            <ActionForm action={addDocumentRequest.bind(null, task.clientId, task.id)} resetOnSuccess className="flex gap-2 border-t border-line px-4 py-2.5">
              <input name="title" placeholder="+ Request a document, e.g. Bank statement Oct" className="field h-8 flex-1 py-1" />
              <SubmitButton size="sm" variant="secondary">
                Add
              </SubmitButton>
            </ActionForm>
          </Card>

          {/* Filing proof */}
          <Card>
            <CardHeader title="Filing proof" subtitle="A task can only be marked filed with an ARN / acknowledgement number or an uploaded acknowledgement." />
            <div className="space-y-3 p-4">
              {task.arn && (
                <p className="text-sm">
                  ARN / Ack no.: <span className="font-mono font-semibold">{task.arn}</span>
                </p>
              )}
              {task.attachments.length > 0 && (
                <ul className="divide-y divide-line rounded-md border border-line">
                  {task.attachments.map((a) => (
                    <li key={a.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                      <FileText className="h-4 w-4 text-muted" />
                      <a href={`/files/${a.id}`} target="_blank" className="flex-1 truncate hover:text-brand-700 hover:underline">
                        {a.fileName}
                      </a>
                      <span className="text-xs text-muted">
                        {Math.ceil(a.size / 1024)} KB · {a.uploadedBy?.name ?? "Client (portal)"}
                      </span>
                      <a href={`/files/${a.id}`} download className="rounded p-1 text-muted hover:text-ink" title="Download">
                        <Download className="h-3.5 w-3.5" />
                      </a>
                      {(task.status !== "FILED" || manager) && (
                        <form action={deleteAttachment.bind(null, a.id)}>
                          <ConfirmButton message={`Delete ${a.fileName}?`} className="rounded p-1 text-muted hover:text-red-700" title="Delete">
                            <Trash2 className="h-3.5 w-3.5" />
                          </ConfirmButton>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <ActionForm action={uploadAttachment.bind(null, task.id)} resetOnSuccess className="flex flex-wrap items-center gap-2">
                <input type="file" name="file" accept=".pdf,.png,.jpg,.jpeg,.webp" className="text-sm file:mr-3 file:rounded-md file:border file:border-line file:bg-white file:px-3 file:py-1.5 file:text-sm" />
                <SubmitButton size="sm" variant="secondary" pendingText="Uploading…">
                  Upload acknowledgement
                </SubmitButton>
                <span className="text-xs text-muted">PDF or image, up to 4 MB</span>
              </ActionForm>
            </div>
          </Card>

          {/* UDIN */}
          <Card>
            <CardHeader title="UDIN" subtitle="Record the UDIN for any report or certificate signed for this filing." />
            {task.udins.length > 0 && (
              <ul className="divide-y divide-line">
                {task.udins.map((u) => (
                  <li key={u.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                    <span className="font-mono font-semibold">{u.udin}</span>
                    <span className="text-muted">{UDIN_TYPES[u.documentType]}</span>
                    <span className="ml-auto text-xs text-muted">
                      {formatDate(u.documentDate)} · {u.signedBy.name}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <ActionForm action={addUdin} resetOnSuccess className="flex flex-wrap gap-2 border-t border-line px-4 py-2.5 first:border-t-0">
              <input type="hidden" name="taskId" value={task.id} />
              <input name="udin" placeholder="18-character UDIN" maxLength={18} className="field h-8 w-48 py-1 font-mono text-xs uppercase" />
              <select name="documentType" className="field h-8 w-auto py-1 text-xs">
                {Object.entries(UDIN_TYPES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <input type="date" name="documentDate" defaultValue={isoDate(today)} className="field h-8 w-36 py-1 text-xs" />
              <select name="signedById" defaultValue={users.find((u) => u.role === "MANAGER")?.id} className="field h-8 w-auto py-1 text-xs">
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    Signed by {u.name}
                  </option>
                ))}
              </select>
              <SubmitButton size="sm" variant="secondary">
                Record
              </SubmitButton>
            </ActionForm>
          </Card>

          {/* Time */}
          <Card>
            <CardHeader title={`Time spent · ${formatMinutes(logged)}`} subtitle="Feeds client profitability." />
            <ActionForm action={logTaskWork.bind(null, task.id)} resetOnSuccess className="flex flex-wrap items-end gap-2 border-b border-line p-4">
              <label className="w-28">
                <span className="label">Time</span>
                <input name="time" placeholder="1h 30m" className="field h-8 py-1" />
              </label>
              <label className="w-36">
                <span className="label">Date</span>
                <input name="date" type="date" defaultValue={isoDate(today)} className="field h-8 py-1" />
              </label>
              <label className="min-w-40 flex-1">
                <span className="label">Note</span>
                <input name="note" className="field h-8 py-1" />
              </label>
              <label className="flex h-8 items-center gap-1.5 text-xs">
                <input type="checkbox" name="billable" defaultChecked /> Billable
              </label>
              <SubmitButton size="sm">Log</SubmitButton>
            </ActionForm>
            <ul className="divide-y divide-line">
              {task.workLogs.map((w) => (
                <li key={w.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                  <Avatar name={w.user.name} size={20} />
                  <span className="w-32 truncate">{w.user.name}</span>
                  <span className="w-16 font-medium tabular-nums">{formatMinutes(w.minutes)}</span>
                  <span className="w-24 text-xs text-muted">{formatDate(w.date)}</span>
                  <span className="flex-1 truncate text-muted">{w.note}</span>
                  {w.userId === user.id && (
                    <form action={deleteTaskWork.bind(null, w.id)}>
                      <button className="text-xs text-muted hover:text-red-700">Delete</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </Card>

          {/* History */}
          <Card>
            <CardHeader title="History" />
            <ul className="space-y-2 p-4">
              {history.length === 0 && <li className="text-sm text-muted">No changes yet.</li>}
              {history.map((h) => (
                <li key={h.id} className="flex items-start gap-2 text-sm">
                  <Avatar name={h.actor?.name} size={20} />
                  <div>
                    <span className="font-medium">{h.actor?.name ?? "System"}</span> <span className="text-muted">{h.summary.replace(`${task.complianceType.name} · ${task.client.name} · ${task.periodLabel}`, "").replace(/^: /, "")}</span>
                    <div className="text-xs text-muted">{formatDateTime(h.createdAt)}</div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Workflow sidebar */}
        <aside className="space-y-4">
          <Card className="p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Workflow</p>

            {task.status === "FILED" ? (
              <div className="space-y-2 text-sm">
                <p className="flex items-center gap-2 font-medium text-emerald-700">
                  <FiledBurst celebrate={justFiled} /> Filed {formatDate(task.filedAt)}
                </p>
                <p className="text-muted">Approved by {task.filedBy?.name ?? "—"}</p>
                {manager && (
                  <form action={setTaskStatus.bind(null, task.id, "IN_PROGRESS")}>
                    <ConfirmButton message="Reopen this filing?" className={buttonClass("secondary", "sm", "mt-2")}>
                      <Undo2 className="h-3.5 w-3.5" /> Reopen
                    </ConfirmButton>
                  </form>
                )}
              </div>
            ) : task.status === "UNDER_REVIEW" ? (
              <div className="space-y-3">
                <p className="text-sm">
                  Waiting for <strong>{task.reviewer?.name ?? "a reviewer"}</strong> to review.
                </p>
                {canApprove ? (
                  <>
                    <ActionForm action={approveAndFile.bind(null, task.id)} className="space-y-2">
                      <Field label="ARN / acknowledgement no.">
                        <input name="arn" defaultValue={task.arn ?? ""} className="field font-mono" />
                      </Field>
                      <SubmitButton className="w-full">Approve & mark filed</SubmitButton>
                    </ActionForm>
                    <ActionForm action={sendBack.bind(null, task.id)} className="space-y-2 border-t border-line pt-3">
                      <textarea name="note" rows={2} placeholder="What needs fixing?" className="field" />
                      <SubmitButton variant="danger" size="sm" className="w-full">
                        Send back to preparer
                      </SubmitButton>
                    </ActionForm>
                  </>
                ) : (
                  <p className="text-xs text-muted">
                    {user.id === task.preparerId ? "You prepared this, so someone else must approve it (maker-checker)." : "Only the reviewer or a manager can approve."}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1">
                  {["NOT_STARTED", "DOCS_PENDING", "IN_PROGRESS"].map((s) => (
                    <form key={s} action={setTaskStatus.bind(null, task.id, s)}>
                      <button disabled={task.status === s} className={cn("rounded-full px-2.5 py-1 text-xs font-medium ring-1 transition", task.status === s ? "bg-ink text-white ring-ink" : "bg-white text-muted ring-line hover:text-ink")}>
                        {TASK_STATUS_META[s].label}
                      </button>
                    </form>
                  ))}
                </div>
                <ActionForm action={submitForReview.bind(null, task.id)}>
                  <SubmitButton className="w-full">Submit for review</SubmitButton>
                </ActionForm>
                <p className="text-xs text-muted">The reviewer approves it and marks it filed with the ARN.</p>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Details" />
            <ActionForm action={updateTaskDetails.bind(null, task.id)} className="space-y-3 p-4">
              <Field label="Preparer (maker)">
                <select name="preparerId" defaultValue={task.preparerId ?? ""} className="field">
                  <option value="">Unassigned</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Reviewer (checker)">
                <select name="reviewerId" defaultValue={task.reviewerId ?? ""} className="field">
                  <option value="">Unassigned</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="ARN / acknowledgement no.">
                <input name="arn" defaultValue={task.arn ?? ""} className="field font-mono" />
              </Field>
              {manager && (
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Fee (₹)">
                    <input name="fee" type="number" step="0.01" min="0" defaultValue={task.fee ?? ""} className="field" />
                  </Field>
                  <Field label="Due date">
                    <input name="dueDate" type="date" defaultValue={isoDate(task.dueDate)} className="field" />
                  </Field>
                </div>
              )}
              <Field label="Notes">
                <textarea name="notes" rows={3} defaultValue={task.notes ?? ""} className="field" />
              </Field>
              <SubmitButton variant="secondary" className="w-full">
                Save details
              </SubmitButton>
            </ActionForm>
          </Card>

          <Card className="p-4 text-sm">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Billing</p>
            <p>
              Fee: <strong>{task.fee ? formatINR(task.fee) : "not set"}</strong>
            </p>
            {task.invoice ? (
              <p className="mt-1">
                Billed on{" "}
                <Link href={`/invoices/${task.invoice.id}`} className="font-mono text-brand-700 hover:underline">
                  {task.invoice.number}
                </Link>
              </p>
            ) : task.status === "FILED" && task.fee ? (
              <p className="mt-1 text-muted">
                Not billed yet —{" "}
                <Link href={`/clients/${task.clientId}#billing`} className="text-brand-700 hover:underline">
                  bill from the client page
                </Link>
              </p>
            ) : (
              <p className="mt-1 text-muted">Billable once filed.</p>
            )}
            <p className="mt-3 text-xs text-muted">
              Period {formatDate(task.periodStart)} – {formatDate(task.periodEnd)}
            </p>
          </Card>
          {pendingDocs.length > 0 && task.status !== "FILED" && <Badge tone="amber">Waiting on {pendingDocs.length} client document(s)</Badge>}
        </aside>
      </div>
    </>
  );
}
