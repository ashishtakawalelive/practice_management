import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

/** Downloads an uploaded filing proof. Only members of the same firm can read it. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const file = await db.attachment.findFirst({ where: { id, orgId: user.orgId } });
  if (!file) return new NextResponse("Not found", { status: 404 });
  // Only formats that can't carry script are shown inline (SVG/HTML are always downloaded).
  const inline = ["application/pdf", "image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.mimeType);
  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": inline ? file.mimeType : "application/octet-stream",
      "Content-Length": String(file.size),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${encodeURIComponent(file.fileName)}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
