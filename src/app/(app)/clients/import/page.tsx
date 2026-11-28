import Link from "next/link";
import { Download } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { Card, CardHeader, PageHeader, buttonClass } from "@/components/ui";
import { ImportForm } from "./import-form";

export const metadata = { title: "Import clients" };

export default async function ImportClientsPage() {
  await requireUser();
  return (
    <>
      <PageHeader
        breadcrumb={
          <Link href="/clients" className="hover:underline">
            Clients
          </Link>
        }
        title="Import clients"
        subtitle="Bring your whole client list in at once from Excel or Tally."
        actions={
          // A file download, not a page navigation — a plain anchor is correct here.
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a href="/clients/import/template" download className={buttonClass("secondary")}>
            <Download className="h-4 w-4" /> Download template
          </a>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <Card>
          <CardHeader title="Upload Excel or CSV" subtitle="Each row becomes a client. Rows with errors or duplicates are skipped and listed." />
          <div className="p-5">
            <ImportForm />
          </div>
        </Card>
        <Card className="self-start">
          <CardHeader title="How to prepare the file" />
          <ol className="list-decimal space-y-2 py-4 pr-5 pl-9 text-sm font-medium text-[var(--n-700)]">
            <li>Download the template, or use your own sheet with a header row.</li>
            <li>
              Recognised columns: <b>Name</b> (required), Entity type, PAN, GSTIN, TAN, CIN, Contact person, Email, Phone, Address, City, State, Pincode.
            </li>
            <li>State can be a name (Maharashtra) or GST code (27). If blank, it&apos;s taken from the GSTIN.</li>
            <li>
              Upload the Excel file (.xlsx) directly — the first sheet is read — or a CSV. From Tally: export the ledger list to Excel first.
            </li>
            <li>Clients already present (same name, PAN or GSTIN) are skipped, so re-uploading is safe.</li>
          </ol>
        </Card>
      </div>
    </>
  );
}
