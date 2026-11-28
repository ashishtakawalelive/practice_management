"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { clientScope } from "@/lib/scope";
import { audit } from "@/lib/audit";
import { toDateOnly } from "@/lib/dates";
import type { FormState } from "@/components/form-bits";

function str(data: FormData, key: string) {
  const v = data.get(key);
  return v == null ? "" : String(v).trim();
}

/* ───────────── DSC tracker ───────────── */

export async function saveDsc(dscId: string | null, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const holderName = str(data, "holderName");
  const expires = str(data, "expiresOn");
  if (!holderName || !expires) return { error: "Holder name and expiry date are required." };
  const clientId = str(data, "clientId") || null;
  if (clientId && (!(await db.client.findFirst({ where: { id: clientId, orgId: user.orgId } })) || !((await clientScope(user)) ?? [clientId]).includes(clientId))) return { error: "Client not found." };
  const fields = {
    holderName,
    holderPan: str(data, "holderPan").toUpperCase() || null,
    clientId,
    dscClass: str(data, "dscClass") || "CLASS_3",
    issuer: str(data, "issuer") || null,
    validFrom: str(data, "validFrom") ? toDateOnly(str(data, "validFrom")) : null,
    expiresOn: toDateOnly(expires),
    custody: str(data, "custody") === "CLIENT" ? "CLIENT" : "FIRM",
    notes: str(data, "notes") || null,
  };
  if (dscId) {
    await db.dsc.updateMany({ where: { id: dscId, orgId: user.orgId }, data: fields });
  } else {
    const d = await db.dsc.create({ data: { orgId: user.orgId, ...fields } });
    await audit(user, "dsc.added", "Dsc", d.id, `DSC of ${holderName}, expires ${expires}`);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteDsc(dscId: string) {
  const user = await requireUser();
  if (!canManage(user)) return;
  const d = await db.dsc.findFirst({ where: { id: dscId, orgId: user.orgId } });
  if (!d) return;
  await db.dsc.delete({ where: { id: d.id } });
  await audit(user, "dsc.deleted", "Dsc", d.id, `Removed DSC of ${d.holderName}`);
  revalidatePath("/", "layout");
}

/* ───────────── UDIN register ───────────── */

export async function addUdin(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const udin = str(data, "udin").toUpperCase().replace(/\s/g, "");
  if (!/^[0-9A-Z]{18}$/.test(udin)) return { error: "UDIN is 18 characters (letters and digits)." };
  const date = str(data, "documentDate");
  if (!date) return { error: "Enter the document date." };
  const taskId = str(data, "taskId") || null;
  let clientId = str(data, "clientId") || null;
  if (taskId) {
    const t = await db.complianceTask.findFirst({ where: { id: taskId, orgId: user.orgId } });
    if (!t) return { error: "Task not found." };
    clientId = t.clientId;
  }
  if (clientId && (!(await db.client.findFirst({ where: { id: clientId, orgId: user.orgId } })) || !((await clientScope(user)) ?? [clientId]).includes(clientId))) return { error: "Client not found." };
  const signedById = str(data, "signedById") || user.id;
  if (!(await db.user.findFirst({ where: { id: signedById, orgId: user.orgId } }))) return { error: "Signing member not found." };
  if (await db.udin.findFirst({ where: { orgId: user.orgId, udin } })) return { error: `UDIN ${udin} is already recorded.` };
  const u = await db.udin.create({
    data: {
      orgId: user.orgId,
      udin,
      clientId,
      taskId,
      documentType: str(data, "documentType") || "OTHER",
      description: str(data, "description") || null,
      documentDate: toDateOnly(date),
      signedById,
    },
  });
  await audit(user, "udin.added", "Udin", u.id, `UDIN ${udin} recorded`);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteUdin(udinId: string) {
  const user = await requireUser();
  if (!canManage(user)) return;
  const u = await db.udin.findFirst({ where: { id: udinId, orgId: user.orgId } });
  if (!u) return;
  await db.udin.delete({ where: { id: u.id } });
  await audit(user, "udin.deleted", "Udin", u.id, `UDIN ${u.udin} removed`);
  revalidatePath("/", "layout");
}
