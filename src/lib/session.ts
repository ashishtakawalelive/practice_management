import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "caorg_session";
export const PORTAL_COOKIE = "caorg_portal";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days
const STAFF_AUDIENCE = "caorg:staff";
const PORTAL_AUDIENCE = "caorg:portal";

export type SessionPayload = { userId: string; orgId: string; role: string };
export type PortalPayload = { clientUserId: string; clientId: string; orgId: string };

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(s);
}

function sign(payload: Record<string, unknown>, audience: string) {
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setAudience(audience).setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(secret());
}

/* Staff and client-portal tokens carry different audiences, so neither can be used in place of the other. */

export async function signSession(payload: SessionPayload) {
  return sign(payload, STAFF_AUDIENCE);
}

export async function verifySession(token?: string): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: STAFF_AUDIENCE });
    return typeof payload.userId === "string" ? (payload as unknown as SessionPayload) : null;
  } catch {
    return null;
  }
}

export async function signPortalSession(payload: PortalPayload) {
  return sign(payload, PORTAL_AUDIENCE);
}

export async function verifyPortalSession(token?: string): Promise<PortalPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: PORTAL_AUDIENCE });
    return typeof payload.clientUserId === "string" ? (payload as unknown as PortalPayload) : null;
  } catch {
    return null;
  }
}

export const SESSION_MAX_AGE = MAX_AGE;
