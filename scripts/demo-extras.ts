/* One-off: default checklists on the demo firm's compliances, checklist steps on its open tasks, and two sample notices. */
import { PrismaClient } from "@prisma/client";
import { DEFAULT_COMPLIANCE_TYPES } from "../src/lib/compliance";

const db = new PrismaClient();
const DAY = 86400000;

async function main() {
  const manager = await db.user.findUnique({ where: { email: "manager@demo.in" } });
  if (!manager) throw new Error("Demo firm not found");
  const orgId = manager.orgId;

  for (const d of DEFAULT_COMPLIANCE_TYPES) {
    await db.complianceType.updateMany({ where: { orgId, code: d.code, checklist: null }, data: { checklist: d.checklist } });
  }
  const types = await db.complianceType.findMany({ where: { orgId } });
  let steps = 0;
  for (const t of types) {
    const lines = (t.checklist ?? "").split("\n").filter(Boolean);
    const tasks = await db.complianceTask.findMany({ where: { complianceTypeId: t.id, checklist: { none: {} } } });
    for (const task of tasks) {
      const done = task.status === "FILED" || task.status === "UNDER_REVIEW";
      await db.taskChecklistItem.createMany({
        data: lines.map((text, position) => ({
          taskId: task.id,
          text,
          position,
          doneAt: done || (task.status === "IN_PROGRESS" && position < lines.length - 1) ? new Date(task.dueDate.getTime() - 2 * DAY) : null,
          doneById: done ? task.preparerId : task.status === "IN_PROGRESS" && position < lines.length - 1 ? task.preparerId : null,
        })),
      });
      steps += lines.length;
    }
  }

  if ((await db.notice.count({ where: { orgId } })) === 0) {
    const mehta = await db.client.findFirst({ where: { orgId, name: { startsWith: "Mehta" } } });
    const anjali = await db.client.findFirst({ where: { orgId, name: { startsWith: "Dr." } } });
    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    if (mehta)
      await db.notice.create({
        data: {
          orgId, clientId: mehta.id, authority: "GST", noticeType: "ASMT-10", reference: "ZD2710240012345", period: "FY 2024-25",
          issueDate: new Date(today.getTime() - 20 * DAY), responseDue: new Date(today.getTime() + 4 * DAY), amountDemanded: 184500,
          status: "DRAFTING", assigneeId: manager.id, notes: "Mismatch between GSTR-1 and GSTR-3B. Reconciliation in progress.",
        },
      });
    if (anjali)
      await db.notice.create({
        data: {
          orgId, clientId: anjali.id, authority: "INCOME_TAX", noticeType: "143(1)(a)", reference: "CPC/2526/A1/123456", period: "AY 2025-26",
          issueDate: new Date(today.getTime() - 10 * DAY), responseDue: new Date(today.getTime() + 12 * DAY), amountDemanded: 12600,
          status: "RECEIVED", notes: "Adjustment proposed on capital gains — check AIS mismatch.",
        },
      });
  }
  console.log(`Checklist steps added: ${steps}`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
