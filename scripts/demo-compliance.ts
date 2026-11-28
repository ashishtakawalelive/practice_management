/* One-off: adds compliance demo data to the demo firm (Sharma & Associates). Safe to re-run: skips if tasks exist. */
import { PrismaClient } from "@prisma/client";
import { DEFAULT_COMPLIANCE_TYPES, periodsDueIn } from "../src/lib/compliance";

const db = new PrismaClient();
const DAY = 86400000;

async function main() {
  const manager = await db.user.findUnique({ where: { email: "manager@demo.in" } });
  if (!manager) throw new Error("Demo firm not found");
  const orgId = manager.orgId;
  if ((await db.complianceTask.count({ where: { orgId } })) > 0) {
    console.log("Demo firm already has compliance tasks — nothing to do.");
    return;
  }
  const users = Object.fromEntries((await db.user.findMany({ where: { orgId } })).map((u) => [u.email.split("@")[0], u]));
  const { rohit, staff: priya, aman, kiran } = users;

  // Cost rates for profitability
  const rates: Record<string, number> = { rohit: 2500, manager: 1500, staff: 400, aman: 500, kiran: 450 };
  for (const [k, rate] of Object.entries(rates)) if (users[k]) await db.user.update({ where: { id: users[k].id }, data: { costPerHour: rate } });

  // Compliance types
  if ((await db.complianceType.count({ where: { orgId } })) === 0) {
    await db.complianceType.createMany({ data: DEFAULT_COMPLIANCE_TYPES.map((t, i) => ({ ...t, orgId, position: i })) });
  }
  const types = Object.fromEntries((await db.complianceType.findMany({ where: { orgId }, include: { overrides: true } })).map((t) => [t.code, t]));

  const clients = Object.fromEntries((await db.client.findMany({ where: { orgId } })).map((c) => [c.name.split(" ")[0], c]));
  await db.client.update({ where: { id: clients.Patil.id }, data: { tan: "PNEP12345A" } });
  await db.client.update({ where: { id: clients.Bluewave.id }, data: { tan: "BLRB54321C" } });
  await db.client.update({ where: { id: clients.GreenLeaf.id }, data: { retainerFee: 8000, retainerDescription: "Monthly retainer — bookkeeping, GST & TDS" } });

  const plan: [string, string[], string, string][] = [
    ["Patil", ["GSTR1", "GSTR3B", "TDS_PAY", "TDS_RETURN", "ADV_TAX", "TAX_AUDIT", "AOC4", "MGT7", "ITR"], priya.id, manager.id],
    ["GreenLeaf", ["GSTR1", "GSTR3B", "TDS_PAY", "ITR"], aman.id, manager.id],
    ["Bluewave", ["GSTR1", "GSTR3B", "TDS_PAY", "TDS_RETURN", "ADV_TAX", "AOC4", "MGT7"], kiran.id, rohit.id],
    ["Mehta", ["GSTR1", "GSTR3B", "TAX_AUDIT", "ITR"], aman.id, manager.id],
    ["Dr.", ["ITR", "ADV_TAX"], kiran.id, rohit.id],
    ["Sai", ["TDS_PAY", "ITR"], priya.id, manager.id],
  ];
  for (const [name, codes, preparerId, reviewerId] of plan) {
    for (const code of codes) {
      await db.clientCompliance.create({ data: { clientId: clients[name].id, complianceTypeId: types[code].id, preparerId, reviewerId } });
    }
  }

  // Generate tasks due Oct, Nov, Dec 2026 (relative to today)
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const months = [-1, 0, 1].map((k) => {
    const t = today.getUTCFullYear() * 12 + today.getUTCMonth() + k;
    return { y: Math.floor(t / 12), m: t % 12 };
  });
  const links = await db.clientCompliance.findMany({ where: { client: { orgId } }, include: { complianceType: { include: { overrides: true } } } });
  let n = 0;
  for (const { y, m } of months) {
    for (const cc of links) {
      const t = cc.complianceType;
      for (const { period, dueDate } of periodsDueIn(t, y, m)) {
        const docs = (t.documents ?? "").split("\n").filter(Boolean);
        const age = (today.getTime() - dueDate.getTime()) / DAY; // >0 = past due
        let status = "NOT_STARTED";
        if (age > 3) status = "FILED";
        else if (age >= -2) status = n % 3 === 0 ? "UNDER_REVIEW" : n % 3 === 1 ? "IN_PROGRESS" : "DOCS_PENDING";
        else if (age > -12) status = n % 2 === 0 ? "DOCS_PENDING" : "IN_PROGRESS";
        else status = docs.length ? "DOCS_PENDING" : "NOT_STARTED";
        const docsReceived = status !== "DOCS_PENDING";
        const task = await db.complianceTask.create({
          data: {
            orgId,
            clientId: cc.clientId,
            complianceTypeId: t.id,
            period: period.key,
            periodLabel: period.label,
            periodStart: period.start,
            periodEnd: period.end,
            dueDate,
            status,
            preparerId: cc.preparerId,
            reviewerId: cc.reviewerId,
            fee: t.defaultFee,
            ...(status === "FILED"
              ? { arn: `AA${String(270000000000 + n * 7919).slice(0, 12)}${String.fromCharCode(65 + (n % 26))}`, filedAt: new Date(dueDate.getTime() - DAY), filedById: cc.reviewerId }
              : {}),
            documents: {
              create: docs.map((title, i) => ({
                orgId,
                clientId: cc.clientId,
                title,
                status: docsReceived || i > 0 ? "RECEIVED" : "PENDING",
                receivedAt: docsReceived || i > 0 ? new Date(dueDate.getTime() - 6 * DAY) : null,
                requestedAt: new Date(dueDate.getTime() - 12 * DAY),
                ...(docsReceived || i > 0 ? {} : { reminderCount: n % 3, lastReminderAt: n % 3 ? new Date(today.getTime() - 2 * DAY) : null }),
              })),
            },
          },
        });
        if (status === "FILED" || status === "UNDER_REVIEW" || status === "IN_PROGRESS") {
          await db.workLog.create({
            data: { complianceTaskId: task.id, userId: cc.preparerId!, minutes: 45 + (n % 5) * 30, date: new Date(dueDate.getTime() - 3 * DAY), note: "Prepared return", billable: true },
          });
        }
        n++;
      }
    }
  }

  // Leave blackout during GSTR-3B week
  const y = today.getUTCFullYear();
  const mo = today.getUTCMonth();
  await db.leaveBlackout.create({ data: { orgId, startDate: new Date(Date.UTC(y, mo + 1, 17)), endDate: new Date(Date.UTC(y, mo + 1, 20)), reason: "GSTR-3B & TDS week" } });

  // DSCs
  await db.dsc.createMany({
    data: [
      { orgId, clientId: clients.Patil.id, holderName: "Suresh Patil (Director)", holderPan: "ABCPP1234K", expiresOn: new Date(today.getTime() + 18 * DAY), issuer: "eMudhra", custody: "FIRM" },
      { orgId, clientId: clients.Patil.id, holderName: "Anita Patil (Director)", holderPan: "ABCPP5678L", expiresOn: new Date(today.getTime() - 4 * DAY), issuer: "eMudhra", custody: "CLIENT" },
      { orgId, clientId: clients.Bluewave.id, holderName: "Arjun Rao (Director)", holderPan: "AFRPR2468M", expiresOn: new Date(today.getTime() + 300 * DAY), issuer: "Capricorn", custody: "FIRM" },
    ],
  });

  // UDIN on a filed tax audit, if one exists
  const ta = await db.complianceTask.findFirst({ where: { orgId, complianceType: { code: "TAX_AUDIT" }, status: "FILED" } });
  await db.udin.create({
    data: { orgId, udin: "26123456ABCDEF1234", clientId: ta?.clientId ?? clients.Mehta.id, taskId: ta?.id, documentType: "TAX_AUDIT", description: "Form 3CB-3CD", documentDate: ta?.filedAt ?? today, signedById: rohit.id },
  });

  console.log(`Demo compliance data added: ${n} tasks.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
