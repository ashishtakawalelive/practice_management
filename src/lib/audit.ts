import "server-only";
import { db } from "./db";

/** Records a firm-wide audit entry. Never throws: auditing must not break the action itself. */
export async function audit(
  actor: { id: string; orgId: string },
  action: string,
  entity: string,
  entityId: string | null,
  summary: string,
) {
  try {
    await db.auditLog.create({ data: { orgId: actor.orgId, actorId: actor.id, action, entity, entityId, summary } });
  } catch (e) {
    console.error("audit log failed", e);
  }
}
