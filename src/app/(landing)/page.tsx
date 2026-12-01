import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import { APP_NAME } from "@/lib/constants";
import { SALES_MESSAGE, SALES_WHATSAPP } from "@/lib/site";
import type { Cta } from "./bits";
import { Landing } from "./landing";
import "./landing.css";

const TITLE = `${APP_NAME}: home by six, even on the 20th`;
const DESCRIPTION = "One board for every due date, document, review and invoice. Built for CA firms.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, siteName: APP_NAME, type: "website", locale: "en_IN" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

/** Matches the night sky the page opens with; landing.tsx changes it when the light comes on. */
export const viewport: Viewport = { themeColor: "#1f1135" };

/**
 * The public front door: everyone who opens the shared link lands here, signed in or not.
 * Deliberately imports nothing that touches the database, so a first visit from a phone starts fast.
 */
export default async function LandingPage() {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  const app: Cta = session ? { href: "/dashboard", label: "Open dashboard" } : { href: "/login", label: "Log in" };
  const lead: Cta = SALES_WHATSAPP
    ? { href: `https://wa.me/${SALES_WHATSAPP}?text=${encodeURIComponent(SALES_MESSAGE)}`, label: "Book a demo", external: true }
    : process.env.ALLOW_SIGNUP === "true"
      ? { href: "/signup", label: "Create your workspace" }
      : { href: "/guide", label: "See how it works" };
  return <Landing app={app} lead={lead} />;
}
