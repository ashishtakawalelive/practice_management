import { cookies } from "next/headers";
import { APP_NAME } from "@/lib/constants";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import { Journey } from "./journey";
import "./guide.css";

export const metadata = { title: "User guide", description: `Step-by-step guide to ${APP_NAME}: from first sign-in to a paid invoice.` };

/** Public page: it holds no firm data, so staff and client contacts can read it before signing in. */
export default async function GuidePage() {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  return <Journey signedIn={!!session} />;
}
