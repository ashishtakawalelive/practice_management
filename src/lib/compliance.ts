import { db } from "./db";

/* ───────────────────────── Statuses ───────────────────────── */

export const TASK_STATUSES = ["NOT_STARTED", "DOCS_PENDING", "IN_PROGRESS", "UNDER_REVIEW", "FILED"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_META: Record<string, { label: string; short: string; cell: string; tone: "gray" | "amber" | "blue" | "violet" | "green" }> = {
  NOT_STARTED: { label: "Not started", short: "NS", cell: "bg-white text-[var(--n-600)] ring-1 ring-inset ring-[var(--n-300)]", tone: "gray" },
  DOCS_PENDING: { label: "Docs pending", short: "DP", cell: "bg-[var(--n-50)] text-[var(--n-700)] border border-dashed border-[var(--n-500)]", tone: "amber" },
  IN_PROGRESS: { label: "In progress", short: "IP", cell: "bg-[var(--b-50)] text-[var(--b-800)] ring-1 ring-inset ring-[var(--b-200)]", tone: "blue" },
  UNDER_REVIEW: { label: "Under review", short: "UR", cell: "bg-[var(--b-200)] text-[var(--b-900)] ring-1 ring-inset ring-[var(--b-300)]", tone: "violet" },
  FILED: { label: "Filed", short: "✓", cell: "bg-[var(--b-600)] text-white", tone: "green" },
};

export const COMPLIANCE_CATEGORIES: Record<string, string> = {
  GST: "GST",
  TDS: "TDS",
  INCOME_TAX: "Income tax",
  ROC: "ROC / MCA",
  OTHER: "Other",
};

export const FREQUENCIES: Record<string, string> = { MONTHLY: "Monthly", QUARTERLY: "Quarterly", ANNUAL: "Annual" };

/* ───────────────────────── Default compliance list ───────────────────────── */

/** Starting set for a new firm. Every value is editable per firm under Compliance setup. */
export const DEFAULT_COMPLIANCE_TYPES = [
  { code: "GSTR1", name: "GSTR-1", category: "GST", frequency: "MONTHLY", dueDay: 11, dueMonthOffset: 1, defaultFee: 1500, documents: "Sales register / invoices\nCredit and debit notes" , checklist: "Match sales register with e-invoices / e-way bills\nVerify B2B GSTINs and place of supply\nInclude credit and debit notes\nHSN summary checked" },
  { code: "GSTR3B", name: "GSTR-3B", category: "GST", frequency: "MONTHLY", dueDay: 20, dueMonthOffset: 1, defaultFee: 2000, documents: "Purchase register\nGSTR-2B reconciliation\nBank statement" , checklist: "Reconcile ITC with GSTR-2B\nCheck RCM liability\nVerify output tax matches GSTR-1\nInterest / late fee computed\nClient approved the tax payable" },
  { code: "GSTR9", name: "GSTR-9 annual return", category: "GST", frequency: "ANNUAL", dueDay: 31, dueMonthOffset: 9, defaultFee: 10000, documents: "Annual sales and purchase summary\nAudited financials" , checklist: "Reconcile annual GSTR-1 and GSTR-3B\nReconcile ITC with books and 2B\nHSN summary for the year" },
  { code: "TDS_PAY", name: "TDS payment (Challan 281)", category: "TDS", frequency: "MONTHLY", dueDay: 7, dueMonthOffset: 1, defaultFee: 1000, documents: "Salary and vendor payment details" , checklist: "Compute TDS section-wise\nVerify PAN of deductees\nChallan 281 generated and paid" },
  { code: "TDS_RETURN", name: "TDS return (24Q / 26Q)", category: "TDS", frequency: "QUARTERLY", dueDay: 31, dueMonthOffset: 1, defaultFee: 3500, documents: "Challan details\nDeductee PAN list" , checklist: "Match challans with deductions\nPAN validation done (no invalid PANs)\nFVU generated and validated" },
  { code: "ADV_TAX", name: "Advance tax", category: "INCOME_TAX", frequency: "QUARTERLY", dueDay: 15, dueMonthOffset: 0, defaultFee: 1500, documents: "Estimated income for the year" , checklist: "Estimate income for the year\nCompute instalment due\nChallan 280 paid" },
  { code: "ITR", name: "Income tax return", category: "INCOME_TAX", frequency: "ANNUAL", dueDay: 31, dueMonthOffset: 4, defaultFee: 5000, documents: "Form 16 / 16A\nBank statements\nAIS / TIS\nInvestment proofs (80C, 80D)" , checklist: "Download AIS / TIS / 26AS\nReconcile income with AIS\nClaim deductions with proof\nTax computation approved by client\nITR verified (e-verification)" },
  { code: "TAX_AUDIT", name: "Tax audit (Form 3CD)", category: "INCOME_TAX", frequency: "ANNUAL", dueDay: 30, dueMonthOffset: 6, defaultFee: 45000, documents: "Books of accounts\nFixed asset register\nBank statements" , checklist: "Books finalised\nForm 3CD clauses checked\nCARO / disallowances reviewed\nUDIN generated" },
  { code: "AOC4", name: "AOC-4 (financial statements)", category: "ROC", frequency: "ANNUAL", dueDay: 30, dueMonthOffset: 7, defaultFee: 6000, documents: "Audited financial statements\nBoard report" , checklist: "Audited financials signed\nBoard report attached\nDirectors' DSC valid" },
  { code: "MGT7", name: "MGT-7 / 7A (annual return)", category: "ROC", frequency: "ANNUAL", dueDay: 29, dueMonthOffset: 8, defaultFee: 6000, documents: "Shareholding pattern\nDirector details" , checklist: "Shareholding pattern verified\nDirector details updated\nDirectors' DSC valid" },
];

/** Creates the default compliance list for a firm if it has none yet. */
export async function ensureComplianceTypes(orgId: string) {
  const count = await db.complianceType.count({ where: { orgId } });
  if (count > 0) return;
  await db.complianceType.createMany({
    data: DEFAULT_COMPLIANCE_TYPES.map((t, i) => ({ ...t, orgId, position: i })),
    skipDuplicates: true,
  });
}

/* ───────────────────────── Periods and due dates ───────────────────────── */

export type Period = { key: string; label: string; start: Date; end: Date };

const MONTH = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });
const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d));
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const yy = (n: number) => String(n % 100).padStart(2, "0");

/** The period that ends in month (y, m), or null if this frequency has no period ending then. m is 0-based. */
export function periodEndingIn(frequency: string, y: number, m: number): Period | null {
  if (frequency === "MONTHLY") {
    return { key: `${y}-${String(m + 1).padStart(2, "0")}`, label: MONTH.format(utc(y, m, 1)), start: utc(y, m, 1), end: utc(y, m, daysIn(y, m)) };
  }
  if (frequency === "QUARTERLY") {
    if (![2, 5, 8, 11].includes(m)) return null;
    const fy = m >= 3 ? y : y - 1;
    const q = m === 5 ? 1 : m === 8 ? 2 : m === 11 ? 3 : 4;
    return { key: `FY${fy}-${yy(fy + 1)}-Q${q}`, label: `Q${q} FY ${fy}-${yy(fy + 1)}`, start: utc(y, m - 2, 1), end: utc(y, m, daysIn(y, m)) };
  }
  if (frequency === "ANNUAL") {
    if (m !== 2) return null;
    const fy = y - 1;
    return { key: `FY${fy}-${yy(y)}`, label: `FY ${fy}-${yy(y)}`, start: utc(fy, 3, 1), end: utc(y, 2, 31) };
  }
  return null;
}

type TypeRule = { frequency: string; dueDay: number; dueMonthOffset: number; overrides?: { period: string; dueDate: Date }[] };

/** Due date for a period: dueDay of (period's last month + offset), unless overridden (deadline extension). */
export function dueDateFor(type: TypeRule, period: Period) {
  const o = type.overrides?.find((x) => x.period === period.key);
  if (o) return o.dueDate;
  const total = period.end.getUTCFullYear() * 12 + period.end.getUTCMonth() + type.dueMonthOffset;
  const y = Math.floor(total / 12);
  const m = total % 12;
  return utc(y, m, Math.min(type.dueDay, daysIn(y, m)));
}

/** All periods of this compliance whose due date falls in month (y, m). */
export function periodsDueIn(type: TypeRule, y: number, m: number) {
  const out: { period: Period; dueDate: Date }[] = [];
  for (let k = 0; k <= 15; k++) {
    const total = y * 12 + m - k;
    const period = periodEndingIn(type.frequency, Math.floor(total / 12), total % 12);
    if (!period) continue;
    const dueDate = dueDateFor(type, period);
    if (dueDate.getUTCFullYear() === y && dueDate.getUTCMonth() === m) out.push({ period, dueDate });
  }
  return out;
}

/** Recent periods for the "deadline extension" picker. */
export function recentPeriods(frequency: string, from: Date, count = 8) {
  const out: Period[] = [];
  let total = from.getUTCFullYear() * 12 + from.getUTCMonth() + 3;
  while (out.length < count && total > from.getUTCFullYear() * 12 - 36) {
    const p = periodEndingIn(frequency, Math.floor(total / 12), total % 12);
    if (p) out.push(p);
    total--;
  }
  return out;
}

/* ───────────────────────── Task generation ───────────────────────── */

/**
 * Creates the compliance tasks due in month (y, m) for every active client compliance of a firm.
 * Existing tasks are left untouched, so this is safe to run repeatedly (button or daily cron).
 */
export async function generateTasks(orgId: string, y: number, m: number) {
  await ensureComplianceTypes(orgId);
  const links = await db.clientCompliance.findMany({
    where: { active: true, client: { orgId, active: true }, complianceType: { active: true } },
    include: { complianceType: { include: { overrides: true } } },
  });
  let created = 0;
  for (const cc of links) {
    const t = cc.complianceType;
    for (const { period, dueDate } of periodsDueIn(t, y, m)) {
      const exists = await db.complianceTask.findUnique({
        where: { clientId_complianceTypeId_period: { clientId: cc.clientId, complianceTypeId: t.id, period: period.key } },
        select: { id: true },
      });
      if (exists) continue;
      const docs = (t.documents ?? "").split("\n").map((d) => d.trim()).filter(Boolean);
      const steps = (t.checklist ?? "").split("\n").map((d) => d.trim()).filter(Boolean);
      await db.complianceTask.create({
        data: {
          orgId,
          clientId: cc.clientId,
          complianceTypeId: t.id,
          period: period.key,
          periodLabel: period.label,
          periodStart: period.start,
          periodEnd: period.end,
          dueDate,
          status: docs.length ? "DOCS_PENDING" : "NOT_STARTED",
          preparerId: cc.preparerId,
          reviewerId: cc.reviewerId,
          fee: cc.fee ?? t.defaultFee,
          documents: { create: docs.map((title) => ({ orgId, clientId: cc.clientId, title })) },
          checklist: { create: steps.map((text, position) => ({ text, position })) },
        },
      });
      created++;
    }
  }
  return created;
}

/* ───────────────────────── Helpers ───────────────────────── */

export function parseMonthParam(value?: string) {
  const now = new Date(Date.now() + 5.5 * 3600 * 1000);
  const mt = value?.match(/^(\d{4})-(\d{2})$/);
  const y = mt ? parseInt(mt[1], 10) : now.getUTCFullYear();
  const m = mt ? parseInt(mt[2], 10) - 1 : now.getUTCMonth();
  const key = (yr: number, mo: number) => `${yr}-${String(mo + 1).padStart(2, "0")}`;
  return {
    y,
    m,
    key: key(y, m),
    prev: key(m === 0 ? y - 1 : y, (m + 11) % 12),
    next: key(m === 11 ? y + 1 : y, (m + 1) % 12),
    start: utc(y, m, 1),
    end: utc(y, m, daysIn(y, m)),
    label: new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(utc(y, m, 1)),
  };
}

/** WhatsApp click-to-chat link. Indian 10-digit numbers get +91. */
export function whatsappLink(phone: string | null | undefined, text: string) {
  let digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length === 10) digits = "91" + digits;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function mailtoLink(email: string | null | undefined, subject: string, body: string) {
  return `mailto:${email ?? ""}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
