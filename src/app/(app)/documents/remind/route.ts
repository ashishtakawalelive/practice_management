import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { mailtoLink, whatsappLink } from "@/lib/compliance";

/**
 * One-click reminder: logs the reminder on every pending document, then opens WhatsApp (wa.me) or the
 * mail app with the list pre-filled. ?client=<id>[&task=<id>]&via=whatsapp|email
 */
export async function GET(req: Request) {
  const user = await requireUser();
  const url = new URL(req.url);
  const clientId = url.searchParams.get("client") ?? "";
  const taskId = url.searchParams.get("task");
  const via = url.searchParams.get("via") === "email" ? "email" : "whatsapp";

  const client = await db.client.findFirst({ where: { id: clientId, orgId: user.orgId } });
  if (!client) return new NextResponse("Client not found", { status: 404 });
  const docs = await db.documentRequest.findMany({
    where: { orgId: user.orgId, clientId: client.id, status: "PENDING", ...(taskId ? { taskId } : {}) },
    include: { task: { include: { complianceType: true } } },
    orderBy: { requestedAt: "asc" },
  });
  if (docs.length === 0) return NextResponse.redirect(new URL(taskId ? `/compliance/tasks/${taskId}` : "/documents", req.url));

  const lines = docs.map((d, i) => `${i + 1}. ${d.title}${d.task ? ` (${d.task.complianceType.name} – ${d.task.periodLabel})` : ""}`);
  const greeting = `Dear ${client.contactPerson || client.name},`;
  const body = `${greeting}\n\nTo complete your filings on time, we still need the following:\n${lines.join("\n")}\n\nPlease share them at the earliest.\n\nRegards,\n${user.name}\n${user.org.name}`;

  await db.documentRequest.updateMany({ where: { id: { in: docs.map((d) => d.id) } }, data: { lastReminderAt: new Date(), reminderCount: { increment: 1 } } });
  await audit(user, "documents.reminded", "Client", client.id, `${via === "email" ? "Email" : "WhatsApp"} reminder to ${client.name} for ${docs.length} document(s)`);

  const target = via === "email" ? mailtoLink(client.email, `Documents pending – ${user.org.name}`, body) : whatsappLink(client.phone, body);
  return NextResponse.redirect(target);
}
