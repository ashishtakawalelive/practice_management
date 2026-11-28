import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import { PORTAL_COOKIE, SESSION_MAX_AGE, signPortalSession, verifyPortalSession } from "./session";

export async function startPortalSession(cu: { id: string; clientId: string; orgId: string }) {
  const token = await signPortalSession({ clientUserId: cu.id, clientId: cu.clientId, orgId: cu.orgId });
  (await cookies()).set(PORTAL_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/portal",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function endPortalSession() {
  (await cookies()).delete({ name: PORTAL_COOKIE, path: "/portal" });
}

/** The signed-in client contact with their client and firm, or a redirect to the portal sign-in. */
export const requirePortalUser = cache(async () => {
  const session = await verifyPortalSession((await cookies()).get(PORTAL_COOKIE)?.value);
  if (!session) redirect("/portal/login");
  const cu = await db.clientUser.findUnique({ where: { id: session.clientUserId }, include: { client: true, org: true } });
  if (!cu || !cu.active || !cu.client.active || cu.clientId !== session.clientId) redirect("/portal/login");
  return cu;
});
