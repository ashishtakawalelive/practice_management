import "server-only";
import { db } from "./db";

type Note = { kind: string; title: string; body?: string | null; href?: string | null };

/**
 * In-app notification to one or more people. The person who caused the event is never notified,
 * duplicates are removed, and failures are swallowed so the main action always succeeds.
 */
export async function notify(actor: { id: string; orgId: string }, userIds: (string | null | undefined)[], note: Note) {
  const targets = [...new Set(userIds.filter((u): u is string => !!u && u !== actor.id))];
  if (targets.length === 0) return;
  try {
    await db.notification.createMany({
      data: targets.map((userId) => ({ orgId: actor.orgId, userId, kind: note.kind, title: note.title, body: note.body ?? null, href: note.href ?? null })),
    });
  } catch (e) {
    console.error("notify failed", e);
  }
}

/** All active managers of a firm (for approvals and escalations). */
export async function managerIds(orgId: string) {
  return (await db.user.findMany({ where: { orgId, role: "MANAGER", active: true }, select: { id: true } })).map((u) => u.id);
}
