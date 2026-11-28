"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { toDateOnly } from "@/lib/dates";
import { NOTICE_STATUSES } from "@/lib/constants";
import type { FormState } from "@/components/form-bits";



function str(data: FormData, key: string) {
  const v = data.get(key);
  return v == null ? "" : String(v).trim();
}
const date = (v: string) => (v ? toDateOnly(v) : null);

export async function saveNotice(noticeId: string | null, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const clientId = str(data, "clientId");
  const client = await db.client.findFirst({ where: { id: clientId, orgId: user.orgId } });
  if (!client) return { error: "Choose the client." };
  const noticeType = str(data, "noticeType");
  const issue = str(data, "issueDate");
  if (!noticeType || !issue) return { error: "Notice type and issue date are required." };
  const assigneeId = str(data, "assigneeId") || null;
  if (assigneeId && !(await db.user.findFirst({ where: { id: assigneeId, orgId: user.orgId } }))) return { error: "Assignee not found." };
  const status = NOTICE_STATUSES.includes(str(data, "status")) ? str(data, "status") : "RECEIVED";
  const amount = str(data, "amountDemanded");
  const fields = {
    clientId,
    authority: str(data, "authority") || "GST",
    noticeType,
    reference: str(data, "reference") || null,
    period: str(data, "period") || null,
    issueDate: toDateOnly(issue),
    responseDue: date(str(data, "responseDue")),
    hearingDate: date(str(data, "hearingDate")),
    amountDemanded: amount ? Math.max(0, parseFloat(amount) || 0) : null,
    status,
    assigneeId,
    repliedOn: date(str(data, "repliedOn")),
    outcome: str(data, "outcome") || null,
    notes: str(data, "notes") || null,
  };

  let id = noticeId;
  if (noticeId) {
    const existing = await db.notice.findFirst({ where: { id: noticeId, orgId: user.orgId } });
    if (!existing) return { error: "Notice not found." };
    await db.notice.update({ where: { id: existing.id }, data: fields });
    if (existing.status !== status) await audit(user, "notice.status", "Notice", existing.id, `${noticeType} for ${client.name}: ${existing.status} → ${status}`);
    if (assigneeId && assigneeId !== existing.assigneeId)
      await notify(user, [assigneeId], { kind: "notice.assigned", title: `Notice assigned to you: ${noticeType}`, body: client.name, href: `/notices/${existing.id}` });
  } else {
    const n = await db.notice.create({ data: { orgId: user.orgId, ...fields } });
    id = n.id;
    await audit(user, "notice.added", "Notice", n.id, `${noticeType} received for ${client.name}`);
    await notify(user, [assigneeId], { kind: "notice.assigned", title: `Notice assigned to you: ${noticeType}`, body: client.name, href: `/notices/${n.id}` });
  }
  revalidatePath("/", "layout");
  redirect(`/notices/${id}`);
}

export async function uploadNoticeFile(noticeId: string, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const notice = await db.notice.findFirst({ where: { id: noticeId, orgId: user.orgId } });
  if (!notice) return { error: "Notice not found." };
  const file = data.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file." };
  if (file.size > 4 * 1024 * 1024) return { error: "Files up to 4 MB only." };
  await db.attachment.create({
    data: {
      orgId: user.orgId,
      noticeId: notice.id,
      category: str(data, "category") || "OTHER",
      fileName: file.name.slice(0, 200),
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      data: Buffer.from(await file.arrayBuffer()),
      uploadedById: user.id,
    },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteNotice(noticeId: string) {
  const user = await requireUser();
  if (!canManage(user)) return;
  const n = await db.notice.findFirst({ where: { id: noticeId, orgId: user.orgId } });
  if (!n) return;
  await db.notice.delete({ where: { id: n.id } });
  await audit(user, "notice.deleted", "Notice", n.id, `Deleted notice ${n.noticeType}`);
  revalidatePath("/", "layout");
  redirect("/notices");
}
