import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateTasks } from "@/lib/compliance";

/**
 * Daily job (Vercel Cron, see vercel.json): creates compliance tasks due this month and next month
 * for every firm. Vercel sends "Authorization: Bearer <CRON_SECRET>" when CRON_SECRET is set.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const ist = new Date(Date.now() + 5.5 * 3600 * 1000);
  const months = [0, 1].map((k) => {
    const total = ist.getUTCFullYear() * 12 + ist.getUTCMonth() + k;
    return { y: Math.floor(total / 12), m: total % 12 };
  });
  const orgs = await db.organization.findMany({ select: { id: true } });
  let created = 0;
  for (const org of orgs) {
    for (const { y, m } of months) created += await generateTasks(org.id, y, m);
  }
  return NextResponse.json({ ok: true, orgs: orgs.length, created });
}
