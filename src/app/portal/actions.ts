"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { endPortalSession, requirePortalUser, startPortalSession } from "@/lib/portal";
import { notify, managerIds } from "@/lib/notify";
import type { FormState } from "@/components/form-bits";

export async function portalLogin(_: FormState, data: FormData): Promise<FormState> {
  const email = String(data.get("email") ?? "").trim().toLowerCase();
  const password = String(data.get("password") ?? "");
  const cu = await db.clientUser.findUnique({ where: { email }, include: { client: true } });
  if (!cu || !cu.active || !cu.client.active || !(await bcrypt.compare(password, cu.passwordHash))) {
    return { error: "Email or password is incorrect." };
  }
  await db.clientUser.update({ where: { id: cu.id }, data: { lastLoginAt: new Date() } });
  await startPortalSession(cu);
  redirect("/portal");
}

export async function portalLogout() {
  await endPortalSession();
  redirect("/portal/login");
}

const MAX_FILE = 4 * 1024 * 1024;

/** A client uploads a requested document. It's attached to the request, marked received and the firm is notified. */
export async function portalUpload(requestId: string, _: FormState, data: FormData): Promise<FormState> {
  const cu = await requirePortalUser();
  const request = await db.documentRequest.findFirst({
    where: { id: requestId, clientId: cu.clientId, orgId: cu.orgId },
    include: { task: { include: { complianceType: true } } },
  });
  if (!request) return { error: "This request is no longer open." };
  const file = data.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file." };
  if (file.size > MAX_FILE) return { error: "Files up to 4 MB only. Split larger files or send them to your CA." };
  const allowed = ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/csv", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-excel", "application/zip"];
  if (file.type && !allowed.includes(file.type)) return { error: "Upload a PDF, image, Excel, CSV or ZIP file." };

  await db.attachment.create({
    data: {
      orgId: cu.orgId,
      clientId: cu.clientId,
      documentRequestId: request.id,
      taskId: request.taskId,
      category: "CLIENT_UPLOAD",
      uploadedByClientId: cu.id,
      fileName: file.name.slice(0, 200),
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      data: Buffer.from(await file.arrayBuffer()),
    },
  });
  await db.documentRequest.update({ where: { id: request.id }, data: { status: "RECEIVED", receivedAt: new Date() } });
  if (request.taskId) {
    const pending = await db.documentRequest.count({ where: { taskId: request.taskId, status: "PENDING" } });
    if (pending === 0) await db.complianceTask.updateMany({ where: { id: request.taskId, status: "DOCS_PENDING" }, data: { status: "NOT_STARTED" } });
  }

  const recipients = [request.task?.preparerId, ...(request.task ? [] : await managerIds(cu.orgId)), cu.client.managerId];
  await notify({ id: `client:${cu.id}`, orgId: cu.orgId }, recipients, {
    kind: "document.uploaded",
    title: `${cu.client.name} uploaded: ${request.title}`,
    body: request.task ? `${request.task.complianceType.name} · ${request.task.periodLabel}` : `by ${cu.name} via the client portal`,
    href: request.taskId ? `/compliance/tasks/${request.taskId}` : `/clients/${cu.clientId}`,
  });
  revalidatePath("/portal");
  return { ok: true };
}
