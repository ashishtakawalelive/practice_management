import { db } from "./db";
import { AVAILABILITY_LABEL, AVAILABILITY_UNAVAILABLE } from "./constants";
import { todayIST } from "./dates";

export type AvailabilityNote = { type: string; label: string; halfDay: boolean; note: string | null; unavailable: boolean };

/** Approved availability entries that cover `date`, keyed by user. */
export async function availabilityOn(orgId: string, date: Date = todayIST()) {
  const entries = await db.availabilityEntry.findMany({
    where: { orgId, status: "APPROVED", startDate: { lte: date }, endDate: { gte: date } },
  });
  const map = new Map<string, AvailabilityNote>();
  for (const e of entries) {
    map.set(e.userId, {
      type: e.type,
      label: AVAILABILITY_LABEL[e.type] + (e.halfDay ? " (half day)" : ""),
      halfDay: e.halfDay,
      note: e.note,
      unavailable: AVAILABILITY_UNAVAILABLE.has(e.type) && !e.halfDay,
    });
  }
  return map;
}

/** Approved or pending leave/absence/OOO for one user overlapping a date. */
export async function conflictFor(userId: string, date: Date) {
  return db.availabilityEntry.findFirst({
    where: {
      userId,
      status: { in: ["APPROVED", "PENDING"] },
      type: { in: [...AVAILABILITY_UNAVAILABLE] },
      startDate: { lte: date },
      endDate: { gte: date },
    },
  });
}

type LeavePolicy = { annualLeaveDays: number; casualLeaveDays: number; sickLeaveDays: number; carryForwardMax: number };

/**
 * Leave balances for one member in a calendar year, by type (approved + pending, working days only).
 * Earned leave also gets unused earned leave from the previous year, capped at the carry-forward limit.
 * Entries recorded before leave types existed count as Earned.
 */
export async function leaveBalances(orgId: string, userId: string, year: number, policy: LeavePolicy) {
  const { workingDaysIn } = await import("./calendar");
  const from = new Date(Date.UTC(year - 1, 0, 1));
  const to = new Date(Date.UTC(year, 11, 31));
  const [entries, holidays] = await Promise.all([
    db.availabilityEntry.findMany({ where: { userId, type: "LEAVE", status: { in: ["APPROVED", "PENDING"] }, startDate: { lte: to }, endDate: { gte: from } } }),
    db.holiday.findMany({ where: { orgId, date: { gte: from, lte: to } }, select: { date: true } }),
  ]);
  const hol = new Set(holidays.map((h) => h.date.getTime()));
  const yFrom = new Date(Date.UTC(year, 0, 1));
  const pFrom = new Date(Date.UTC(year - 1, 0, 1));
  const pTo = new Date(Date.UTC(year - 1, 11, 31));
  const used = (kind: string, a: Date, b: Date) =>
    entries.filter((e) => (e.leaveType ?? "EARNED") === kind).reduce((s, e) => s + workingDaysIn(e, a, b, hol), 0);
  const carry = Math.min(policy.carryForwardMax, Math.max(0, policy.annualLeaveDays - used("EARNED", pFrom, pTo)));
  const mk = (kind: string, quota: number) => ({ kind, quota, used: used(kind, yFrom, to), left: Math.max(0, quota - used(kind, yFrom, to)) });
  return {
    CASUAL: mk("CASUAL", policy.casualLeaveDays),
    SICK: mk("SICK", policy.sickLeaveDays),
    EARNED: { ...mk("EARNED", policy.annualLeaveDays + carry), carry },
    holidays: hol,
    yearFrom: yFrom,
    yearTo: to,
  };
}
