"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertManager, canManage, requireUser } from "@/lib/auth";
import { AVAILABILITY_LABEL, AVAILABILITY_NEEDS_APPROVAL, LEAVE_TYPES } from "@/lib/constants";
import { formatDate, toDateOnly } from "@/lib/dates";
import { audit } from "@/lib/audit";
import { leaveBalances } from "@/lib/availability";
import { workingDaysIn } from "@/lib/calendar";
import { managerIds, notify } from "@/lib/notify";
import type { FormState } from "@/components/form-bits";

function str(data: FormData, key: string) {
  const v = data.get(key);
  return v == null ? "" : String(v).trim();
}
function refresh() {
  revalidatePath("/", "layout");
}

export async function markAvailability(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const type = str(data, "type");
  if (!AVAILABILITY_LABEL[type]) return { error: "Pick a status." };
  const from = str(data, "startDate");
  const to = str(data, "endDate") || from;
  if (!from) return { error: "Pick a date." };
  const startDate = toDateOnly(from);
  const endDate = toDateOnly(to);
  if (endDate < startDate) return { error: "The end date is before the start date." };
  const halfDay = data.get("halfDay") === "on";
  if (halfDay && endDate.getTime() !== startDate.getTime()) return { error: "Half day applies to a single date only." };

  // Managers can record entries for someone else (e.g. marking an absence).
  let userId = user.id;
  const forUser = str(data, "userId");
  if (forUser && forUser !== user.id) {
    if (!canManage(user)) return { error: "Only managers can mark availability for others." };
    const member = await db.user.findFirst({ where: { id: forUser, orgId: user.orgId } });
    if (!member) return { error: "Team member not found." };
    userId = member.id;
  }

  // Peak-season blackout: staff can't take leave in these windows (managers can still record it).
  if (type === "LEAVE" && !canManage(user)) {
    const blocked = await db.leaveBlackout.findFirst({ where: { orgId: user.orgId, startDate: { lte: endDate }, endDate: { gte: startDate } } });
    if (blocked)
      return {
        error: `Leave is blocked ${formatDate(blocked.startDate)} – ${formatDate(blocked.endDate)} (${blocked.reason}). Speak to a manager if it's urgent.`,
      };
  }

  // Leave type and yearly quota per type (calendar year). Staff can't go over; managers can record extra leave.
  const leaveType = type === "LEAVE" ? (LEAVE_TYPES[str(data, "leaveType")] ? str(data, "leaveType") : "CASUAL") : null;
  if (leaveType && !canManage(user)) {
    const year = startDate.getUTCFullYear();
    const bal = await leaveBalances(user.orgId, userId, year, user.org);
    const b = bal[leaveType as "CASUAL" | "SICK" | "EARNED"];
    const requested = workingDaysIn({ startDate, endDate, halfDay }, bal.yearFrom, bal.yearTo, bal.holidays);
    if (requested > b.left)
      return { error: `This needs ${requested} day(s) of ${LEAVE_TYPES[leaveType].toLowerCase()} leave but only ${b.left} of ${b.quota} are left for ${year}. Choose another leave type or speak to a manager.` };
  }

  const overlap = await db.availabilityEntry.findFirst({
    where: { userId, status: { not: "REJECTED" }, startDate: { lte: endDate }, endDate: { gte: startDate } },
  });
  if (overlap)
    return {
      error: `Overlaps an existing entry: ${AVAILABILITY_LABEL[overlap.type]} ${formatDate(overlap.startDate)}${
        overlap.endDate.getTime() !== overlap.startDate.getTime() ? ` – ${formatDate(overlap.endDate)}` : ""
      }. Cancel that one first.`,
    };

  // Leave needs approval, unless a manager is recording it.
  const needsApproval = AVAILABILITY_NEEDS_APPROVAL.has(type) && !canManage(user);
  await db.availabilityEntry.create({
    data: {
      orgId: user.orgId,
      userId,
      type,
      startDate,
      endDate,
      halfDay,
      leaveType,
      note: str(data, "note") || null,
      status: needsApproval ? "PENDING" : "APPROVED",
      approverId: needsApproval ? null : AVAILABILITY_NEEDS_APPROVAL.has(type) ? user.id : null,
    },
  });
  if (needsApproval) {
    await notify(user, await managerIds(user.orgId), {
      kind: "leave.requested",
      title: `Leave request from ${user.name}`,
      body: `${formatDate(startDate)}${endDate.getTime() !== startDate.getTime() ? ` – ${formatDate(endDate)}` : ""}${halfDay ? " (half day)" : ""}`,
      href: "/availability",
    });
  }
  refresh();
  return { ok: true };
}

export async function decideEntry(entryId: string, decision: "APPROVED" | "REJECTED") {
  const user = await requireUser();
  assertManager(user);
  const entry = await db.availabilityEntry.findFirst({ where: { id: entryId, orgId: user.orgId, status: "PENDING" } });
  if (!entry) return;
  await db.availabilityEntry.update({ where: { id: entry.id }, data: { status: decision, approverId: user.id } });
  await notify(user, [entry.userId], {
    kind: "leave.decided",
    title: `Your leave was ${decision === "APPROVED" ? "approved" : "rejected"}`,
    body: `${formatDate(entry.startDate)}${entry.endDate.getTime() !== entry.startDate.getTime() ? ` – ${formatDate(entry.endDate)}` : ""} · by ${user.name}`,
    href: "/availability",
  });
  await audit(user, decision === "APPROVED" ? "leave.approved" : "leave.rejected", "AvailabilityEntry", entry.id, `${decision === "APPROVED" ? "Approved" : "Rejected"} leave ${formatDate(entry.startDate)} – ${formatDate(entry.endDate)}`);
  refresh();
}

export async function cancelEntry(entryId: string) {
  const user = await requireUser();
  const entry = await db.availabilityEntry.findFirst({ where: { id: entryId, orgId: user.orgId } });
  if (!entry) return;
  if (entry.userId !== user.id && !canManage(user)) return;
  await db.availabilityEntry.delete({ where: { id: entry.id } });
  refresh();
}

export async function addHoliday(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  assertManager(user);
  const date = str(data, "date");
  const name = str(data, "name");
  if (!date || !name) return { error: "Enter a date and a name." };
  await db.holiday.create({ data: { orgId: user.orgId, date: toDateOnly(date), name } });
  refresh();
  return { ok: true };
}

export async function deleteHoliday(holidayId: string) {
  const user = await requireUser();
  assertManager(user);
  await db.holiday.deleteMany({ where: { id: holidayId, orgId: user.orgId } });
  refresh();
}

export async function addBlackout(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  assertManager(user);
  const from = str(data, "startDate");
  const to = str(data, "endDate") || from;
  const reason = str(data, "reason");
  if (!from || !reason) return { error: "Enter the dates and a reason (e.g. GSTR-3B week)." };
  const startDate = toDateOnly(from);
  const endDate = toDateOnly(to);
  if (endDate < startDate) return { error: "The end date is before the start date." };
  await db.leaveBlackout.create({ data: { orgId: user.orgId, startDate, endDate, reason } });
  await audit(user, "blackout.added", "LeaveBlackout", null, `Leave blocked ${from} – ${to}: ${reason}`);
  refresh();
  return { ok: true };
}

export async function deleteBlackout(blackoutId: string) {
  const user = await requireUser();
  assertManager(user);
  await db.leaveBlackout.deleteMany({ where: { id: blackoutId, orgId: user.orgId } });
  refresh();
}
