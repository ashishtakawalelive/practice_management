import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requirePortalUser } from "@/lib/portal";
import { InvoiceDocument } from "@/app/(app)/invoices/document";
import { PrintButton } from "@/app/(app)/invoices/[id]/print-button";

export const metadata = { title: "Invoice" };

export default async function PortalInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cu = await requirePortalUser();
  const invoice = await db.invoice.findFirst({
    where: { id, clientId: cu.clientId, orgId: cu.orgId, docType: { in: ["INVOICE", "CREDIT_NOTE"] }, status: { notIn: ["DRAFT", "CANCELLED"] } },
    include: { client: true, lines: { orderBy: { position: "asc" } } },
  });
  if (!invoice) notFound();
  return (
    <>
      <div className="no-print mb-4 flex items-center justify-between gap-3">
        <Link href="/portal" className="text-sm font-bold hover:underline">
          ← Back
        </Link>
        <PrintButton />
      </div>
      <div className="overflow-x-auto">
        <InvoiceDocument doc={invoice} org={cu.org} client={invoice.client} />
      </div>
    </>
  );
}
