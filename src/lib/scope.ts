import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "./db";

type ScopedUser = { id: string; orgId: string; role: string; org: { staffSeeAssignedOnly: boolean } };

/**
 * Client IDs a user may see, or null for "all clients".
 * Only restricts when the firm turned on "Staff see only their clients" and the user is Staff:
 * they then see clients they manage, or where they prepare/review any compliance or task.
 */
export const clientScope = cache(async (user: ScopedUser): Promise<string[] | null> => {
  if (user.role !== "STAFF" || !user.org.staffSeeAssignedOnly) return null;
  const [managed, links, tasks] = await Promise.all([
    db.client.findMany({ where: { orgId: user.orgId, managerId: user.id }, select: { id: true } }),
    db.clientCompliance.findMany({ where: { client: { orgId: user.orgId }, OR: [{ preparerId: user.id }, { reviewerId: user.id }] }, select: { clientId: true } }),
    db.complianceTask.findMany({ where: { orgId: user.orgId, OR: [{ preparerId: user.id }, { reviewerId: user.id }] }, select: { clientId: true }, distinct: ["clientId"] }),
  ]);
  return [...new Set([...managed.map((c) => c.id), ...links.map((l) => l.clientId), ...tasks.map((t) => t.clientId)])];
});

/** Prisma filter on a `clientId` column for the given scope. */
export function byClient(scope: string[] | null) {
  return scope ? { clientId: { in: scope } } : {};
}

/** 404 when a scoped user opens a client they can't see. */
export function assertClientVisible(scope: string[] | null, clientId: string) {
  if (scope && !scope.includes(clientId)) notFound();
}
