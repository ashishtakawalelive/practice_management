"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { assertManager, canManage, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { dueDateFor, generateTasks, parseMonthParam, periodEndingIn, TASK_STATUS_META, COMPLIANCE_CATEGORIES, FREQUENCIES } from "@/lib/compliance";
import { parseDuration, toDateOnly } from "@/lib/dates";
import type { FormState } from "@/components/form-bits";

function str(data: FormData, key: string) {
  const v = data.get(key);
  return v == null ? "" : String(v).trim();
}
function num(data: FormData, key: string) {
  const v = str(data, key);
  if (!v) return null;
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
}
function refresh() {
  revalidatePath("/", "layout");
}

/* ───────────── Generation ───────────── */

export async function generateForMonth(monthKey: string) {
  const user = await requireUser();
  assertManager(user);
  const mo = parseMonthParam(monthKey);
  const n = await generateTasks(user.orgId, mo.y, mo.m);
  await audit(user, "tasks.generated", "ComplianceTask", null, `Generated ${n} tasks due in ${mo.label}`);
  refresh();
  redirect(`/compliance?month=${mo.key}&generated=${n}`);
}

/* ───────────── Compliance types (setup) ───────────── */

export async function saveComplianceType(typeId: string | null, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  assertManager(user);
  const name = str(data, "name");
  const code = str(data, "code").toUpperCase().replace(/[^A-Z0-9_]/g, "");
  const category = str(data, "category");
  const frequency = str(data, "frequency");
  const dueDay = parseInt(str(data, "dueDay"), 10);
  const dueMonthOffset = parseInt(str(data, "dueMonthOffset"), 10);
  if (!name || !code) return { error: "Name and code are required." };
  if (!COMPLIANCE_CATEGORIES[category] || !FREQUENCIES[frequency]) return { error: "Pick a category and frequency." };
  if (!(dueDay >= 1 && dueDay <= 31) || !(dueMonthOffset >= 0 && dueMonthOffset <= 12)) return { error: "Due day must be 1–31 and months after period 0–12." };
  const fields = {
    name,
    code,
    category,
    frequency,
    dueDay,
    dueMonthOffset,
    defaultFee: num(data, "defaultFee"),
    documents: str(data, "documents") || null,
    checklist: str(data, "checklist") || null,
    description: str(data, "description") || null,
  };
  const clash = await db.complianceType.findFirst({ where: { orgId: user.orgId, code, NOT: typeId ? { id: typeId } : undefined } });
  if (clash) return { error: `Code ${code} is already used.` };
  if (typeId) {
    const t = await db.complianceType.findFirst({ where: { id: typeId, orgId: user.orgId } });
    if (!t) return { error: "Not found." };
    await db.complianceType.update({ where: { id: t.id }, data: fields });
    await audit(user, "compliance_type.updated", "ComplianceType", t.id, `Updated ${name}`);
  } else {
    const count = await db.complianceType.count({ where: { orgId: user.orgId } });
    const t = await db.complianceType.create({ data: { ...fields, orgId: user.orgId, position: count } });
    await audit(user, "compliance_type.created", "ComplianceType", t.id, `Added ${name}`);
  }
  refresh();
  if (!typeId) return { ok: true };
  redirect("/compliance/setup");
}

export async function setComplianceTypeActive(typeId: string, active: boolean) {
  const user = await requireUser();
  assertManager(user);
  await db.complianceType.updateMany({ where: { id: typeId, orgId: user.orgId }, data: { active } });
  refresh();
}

/** Deadline extension: sets a new due date for one period and moves existing tasks with it. */
export async function addDueDateOverride(typeId: string, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  assertManager(user);
  const t = await db.complianceType.findFirst({ where: { id: typeId, orgId: user.orgId } });
  if (!t) return { error: "Not found." };
  const period = str(data, "period");
  const date = str(data, "dueDate");
  if (!period || !date) return { error: "Pick the period and the new due date." };
  const dueDate = toDateOnly(date);
  await db.dueDateOverride.upsert({
    where: { complianceTypeId_period: { complianceTypeId: t.id, period } },
    create: { complianceTypeId: t.id, period, dueDate, note: str(data, "note") || null },
    update: { dueDate, note: str(data, "note") || null },
  });
  const moved = await db.complianceTask.updateMany({ where: { complianceTypeId: t.id, period }, data: { dueDate } });
  await audit(user, "due_date.extended", "ComplianceType", t.id, `${t.name} ${period} due date set to ${date} (${moved.count} tasks moved)`);
  refresh();
  return { ok: true };
}

export async function deleteDueDateOverride(overrideId: string) {
  const user = await requireUser();
  assertManager(user);
  const o = await db.dueDateOverride.findFirst({ where: { id: overrideId, complianceType: { orgId: user.orgId } }, include: { complianceType: true } });
  if (!o) return;
  await db.dueDateOverride.delete({ where: { id: o.id } });
  // Move tasks back to the standard due date.
  const sample = await db.complianceTask.findFirst({ where: { complianceTypeId: o.complianceTypeId, period: o.period } });
  if (sample) {
    const end = sample.periodEnd;
    const p = periodEndingIn(o.complianceType.frequency, end.getUTCFullYear(), end.getUTCMonth());
    if (p) await db.complianceTask.updateMany({ where: { complianceTypeId: o.complianceTypeId, period: o.period }, data: { dueDate: dueDateFor(o.complianceType, p) } });
  }
  refresh();
}

/* ───────────── Client ↔ compliance mapping ───────────── */

export async function saveClientCompliances(clientId: string, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  assertManager(user);
  const client = await db.client.findFirst({ where: { id: clientId, orgId: user.orgId } });
  if (!client) return { error: "Client not found." };
  const types = await db.complianceType.findMany({ where: { orgId: user.orgId } });
  const memberIds = new Set((await db.user.findMany({ where: { orgId: user.orgId }, select: { id: true } })).map((u) => u.id));
  const pick = (v: string) => (v && memberIds.has(v) ? v : null);
  const on: string[] = [];
  for (const t of types) {
    const enabled = data.get(`on_${t.id}`) === "on";
    const fields = { preparerId: pick(str(data, `prep_${t.id}`)), reviewerId: pick(str(data, `rev_${t.id}`)), fee: num(data, `fee_${t.id}`), active: enabled };
    const existing = await db.clientCompliance.findUnique({ where: { clientId_complianceTypeId: { clientId, complianceTypeId: t.id } } });
    if (existing) await db.clientCompliance.update({ where: { id: existing.id }, data: fields });
    else if (enabled) await db.clientCompliance.create({ data: { clientId, complianceTypeId: t.id, ...fields } });
    if (enabled) on.push(t.name);
  }
  await audit(user, "client.compliances", "Client", clientId, `${client.name}: ${on.join(", ") || "no compliances"}`);
  refresh();
  return { ok: true };
}

/* ───────────── Task workflow (maker-checker) ───────────── */

async function ownTask(taskId: string) {
  const user = await requireUser();
  const task = await db.complianceTask.findFirst({
    where: { id: taskId, orgId: user.orgId },
    include: { complianceType: true, client: true, _count: { select: { attachments: true } } },
  });
  if (!task) throw new Error("Task not found");
  return { user, task };
}

const label = (t: { complianceType: { name: string }; client: { name: string }; periodLabel: string }) =>
  `${t.complianceType.name} · ${t.client.name} · ${t.periodLabel}`;

/** Preparer-side statuses: not started, docs pending, in progress. */
export async function setTaskStatus(taskId: string, status: string) {
  const { user, task } = await ownTask(taskId);
  if (!["NOT_STARTED", "DOCS_PENDING", "IN_PROGRESS"].includes(status)) return;
  if (task.status === "FILED" && !canManage(user)) return;
  await db.complianceTask.update({ where: { id: task.id }, data: { status, ...(task.status === "FILED" ? { filedAt: null, filedById: null } : {}) } });
  await audit(user, "task.status", "ComplianceTask", task.id, `${label(task)} → ${TASK_STATUS_META[status].label}`);
  refresh();
}

export async function submitForReview(taskId: string, _: FormState, __: FormData): Promise<FormState> {
  const { user, task } = await ownTask(taskId);
  if (task.status === "FILED" || task.status === "UNDER_REVIEW") return { error: "This task is already under review or filed." };
  if (!task.reviewerId) return { error: "Assign a reviewer (in Details) before submitting for review." };
  const openSteps = await db.taskChecklistItem.count({ where: { taskId: task.id, doneAt: null } });
  if (openSteps > 0) return { error: `${openSteps} checklist step(s) are not ticked yet. Complete the checklist before review.` };
  const pendingDocs = await db.documentRequest.count({ where: { taskId: task.id, status: "PENDING" } });
  if (pendingDocs > 0) return { error: `${pendingDocs} client document(s) are still pending. Mark them received first.` };
  await db.complianceTask.update({ where: { id: task.id }, data: { status: "UNDER_REVIEW", reviewNote: null } });
  await audit(user, "task.submitted", "ComplianceTask", task.id, `${label(task)} submitted for review`);
  await notify(user, [task.reviewerId], { kind: "task.review", title: `Review needed: ${task.complianceType.name} · ${task.client.name}`, body: `${task.periodLabel} — submitted by ${user.name}`, href: `/compliance/tasks/${task.id}` });
  refresh();
  return { ok: true };
}

export async function sendBack(taskId: string, _: FormState, data: FormData): Promise<FormState> {
  const { user, task } = await ownTask(taskId);
  if (task.status !== "UNDER_REVIEW") return { error: "Only tasks under review can be sent back." };
  if (user.id !== task.reviewerId && !canManage(user)) return { error: "Only the reviewer or a manager can send this back." };
  const note = str(data, "note");
  if (!note) return { error: "Say what needs fixing." };
  await db.complianceTask.update({ where: { id: task.id }, data: { status: "IN_PROGRESS", reviewNote: note } });
  await audit(user, "task.sent_back", "ComplianceTask", task.id, `${label(task)} sent back: ${note}`);
  await notify(user, [task.preparerId], { kind: "task.sent_back", title: `Sent back: ${task.complianceType.name} · ${task.client.name}`, body: note, href: `/compliance/tasks/${task.id}` });
  refresh();
  return { ok: true };
}

/** Checker approves and marks filed. Needs filing proof (ARN or an uploaded acknowledgement). */
export async function approveAndFile(taskId: string, _: FormState, data: FormData): Promise<FormState> {
  const { user, task } = await ownTask(taskId);
  if (task.status !== "UNDER_REVIEW") return { error: "Submit the task for review first." };
  if (user.id !== task.reviewerId && !canManage(user)) return { error: "Only the reviewer or a manager can approve." };
  if (user.id === task.preparerId) return { error: "Maker-checker: the preparer can't approve their own work." };
  const arn = str(data, "arn") || task.arn;
  if (!arn && task._count.attachments === 0) return { error: "Add the ARN / acknowledgement number or upload the acknowledgement first." };
  await db.complianceTask.update({ where: { id: task.id }, data: { status: "FILED", arn, filedAt: new Date(), filedById: user.id, reviewNote: null } });
  await audit(user, "task.filed", "ComplianceTask", task.id, `${label(task)} filed${arn ? ` (ARN ${arn})` : ""}`);
  await notify(user, [task.preparerId], { kind: "task.filed", title: `Filed: ${task.complianceType.name} · ${task.client.name}`, body: `${task.periodLabel} approved by ${user.name}`, href: `/compliance/tasks/${task.id}` });
  refresh();
  return { ok: true };
}

export async function updateTaskDetails(taskId: string, _: FormState, data: FormData): Promise<FormState> {
  const { user, task } = await ownTask(taskId);
  const members = new Set((await db.user.findMany({ where: { orgId: user.orgId }, select: { id: true } })).map((u) => u.id));
  const prep = str(data, "preparerId");
  const rev = str(data, "reviewerId");
  if (prep && rev && prep === rev) return { error: "Preparer and reviewer must be different people." };
  const due = str(data, "dueDate");
  await db.complianceTask.update({
    where: { id: task.id },
    data: {
      preparerId: prep && members.has(prep) ? prep : null,
      reviewerId: rev && members.has(rev) ? rev : null,
      arn: str(data, "arn") || null,
      notes: str(data, "notes") || null,
      ...(canManage(user) ? { fee: num(data, "fee"), ...(due ? { dueDate: toDateOnly(due) } : {}) } : {}),
    },
  });
  const newPrep = prep && prep !== task.preparerId ? prep : null;
  const newRev = rev && rev !== task.reviewerId ? rev : null;
  await notify(user, [newPrep], { kind: "task.assigned", title: `Assigned to you: ${task.complianceType.name} · ${task.client.name}`, body: `${task.periodLabel} — you are the preparer`, href: `/compliance/tasks/${task.id}` });
  await notify(user, [newRev], { kind: "task.assigned", title: `You are reviewer: ${task.complianceType.name} · ${task.client.name}`, body: task.periodLabel, href: `/compliance/tasks/${task.id}` });
  refresh();
  return { ok: true };
}

/* ───────────── Filing proof ───────────── */

const MAX_FILE = 4 * 1024 * 1024;

export async function uploadAttachment(taskId: string, _: FormState, data: FormData): Promise<FormState> {
  const { user, task } = await ownTask(taskId);
  const file = data.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file." };
  if (file.size > MAX_FILE) return { error: "Files up to 4 MB only." };
  await db.attachment.create({
    data: {
      orgId: user.orgId,
      taskId: task.id,
      fileName: file.name.slice(0, 200),
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      data: Buffer.from(await file.arrayBuffer()),
      uploadedById: user.id,
    },
  });
  await audit(user, "task.proof_uploaded", "ComplianceTask", task.id, `${label(task)}: uploaded ${file.name}`);
  refresh();
  return { ok: true };
}

export async function deleteAttachment(attachmentId: string) {
  const user = await requireUser();
  const a = await db.attachment.findFirst({ where: { id: attachmentId, orgId: user.orgId }, include: { task: true } });
  if (!a) return;
  if (a.task?.status === "FILED" && !canManage(user)) return;
  await db.attachment.delete({ where: { id: a.id } });
  refresh();
}

/* ───────────── Pending documents ───────────── */

async function syncDocStatus(taskId: string | null) {
  if (!taskId) return;
  const task = await db.complianceTask.findUnique({ where: { id: taskId } });
  if (!task) return;
  const pending = await db.documentRequest.count({ where: { taskId, status: "PENDING" } });
  if (pending > 0 && task.status === "NOT_STARTED") await db.complianceTask.update({ where: { id: taskId }, data: { status: "DOCS_PENDING" } });
  if (pending === 0 && task.status === "DOCS_PENDING") await db.complianceTask.update({ where: { id: taskId }, data: { status: "NOT_STARTED" } });
}

export async function addDocumentRequest(clientId: string, taskId: string | null, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const client = await db.client.findFirst({ where: { id: clientId, orgId: user.orgId } });
  if (!client) return { error: "Client not found." };
  if (taskId && !(await db.complianceTask.findFirst({ where: { id: taskId, clientId } }))) return { error: "Task not found." };
  const titles = str(data, "title").split("\n").map((t) => t.trim()).filter(Boolean);
  if (!titles.length) return { error: "What document do you need?" };
  await db.documentRequest.createMany({ data: titles.map((title) => ({ orgId: user.orgId, clientId, taskId, title })) });
  await syncDocStatus(taskId);
  refresh();
  return { ok: true };
}

export async function setDocumentStatus(docId: string, received: boolean) {
  const user = await requireUser();
  const d = await db.documentRequest.findFirst({ where: { id: docId, orgId: user.orgId } });
  if (!d) return;
  await db.documentRequest.update({ where: { id: d.id }, data: { status: received ? "RECEIVED" : "PENDING", receivedAt: received ? new Date() : null } });
  await syncDocStatus(d.taskId);
  refresh();
}

export async function deleteDocumentRequest(docId: string) {
  const user = await requireUser();
  const d = await db.documentRequest.findFirst({ where: { id: docId, orgId: user.orgId } });
  if (!d) return;
  await db.documentRequest.delete({ where: { id: d.id } });
  await syncDocStatus(d.taskId);
  refresh();
}

/* ───────────── Time on compliance tasks ───────────── */

export async function logTaskWork(taskId: string, _: FormState, data: FormData): Promise<FormState> {
  const { user, task } = await ownTask(taskId);
  const minutes = parseDuration(str(data, "time"));
  if (!minutes) return { error: "Enter time like 1h 30m, 45m or 2." };
  const date = str(data, "date");
  await db.workLog.create({
    data: {
      complianceTaskId: task.id,
      userId: user.id,
      minutes,
      date: date ? toDateOnly(date) : toDateOnly(new Date()),
      note: str(data, "note") || null,
      billable: data.get("billable") === "on",
    },
  });
  refresh();
  return { ok: true };
}

export async function deleteTaskWork(logId: string) {
  const user = await requireUser();
  const log = await db.workLog.findFirst({ where: { id: logId, userId: user.id } });
  if (log) await db.workLog.delete({ where: { id: log.id } });
  refresh();
}

/* ───────────── Checklist ───────────── */

export async function toggleChecklistItem(itemId: string) {
  const user = await requireUser();
  const item = await db.taskChecklistItem.findFirst({ where: { id: itemId, task: { orgId: user.orgId } }, include: { task: true } });
  if (!item || (item.task.status === "FILED" && !canManage(user))) return;
  await db.taskChecklistItem.update({
    where: { id: item.id },
    data: item.doneAt ? { doneAt: null, doneById: null } : { doneAt: new Date(), doneById: user.id },
  });
  refresh();
}

export async function addChecklistItem(taskId: string, _: FormState, data: FormData): Promise<FormState> {
  const { task } = await ownTask(taskId);
  const text = str(data, "text");
  if (!text) return { error: "Describe the step." };
  const count = await db.taskChecklistItem.count({ where: { taskId: task.id } });
  await db.taskChecklistItem.create({ data: { taskId: task.id, text, position: count } });
  refresh();
  return { ok: true };
}

export async function deleteChecklistItem(itemId: string) {
  const user = await requireUser();
  const item = await db.taskChecklistItem.findFirst({ where: { id: itemId, task: { orgId: user.orgId } } });
  if (item) await db.taskChecklistItem.delete({ where: { id: item.id } });
  refresh();
}
