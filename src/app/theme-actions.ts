"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { asTheme, THEME_COOKIE } from "@/lib/themes";

/** Remember the chosen colour theme in this browser for a year. */
export async function setTheme(theme: string) {
  (await cookies()).set(THEME_COOKIE, asTheme(theme), { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}
