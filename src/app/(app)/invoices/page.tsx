import { canManage, requireUser } from "@/lib/auth";
import { clientScope } from "@/lib/scope";
import { DocList } from "./doc-list";

export const metadata = { title: "Invoices" };

const TYPES = ["INVOICE", "PROFORMA", "CREDIT_NOTE"];

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ type?: string; filter?: string; q?: string; retainers?: string }> }) {
  const user = await requireUser();
  const scope = await clientScope(user);
  const sp = await searchParams;
  const type = sp.type && TYPES.includes(sp.type) ? sp.type : "INVOICE";
  const ist = new Date(Date.now() + 5.5 * 3600 * 1000);
  const month = `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, "0")}`;
  return (
    <DocList
      orgId={user.orgId}
      basePath="/invoices"
      docTypes={TYPES}
      activeType={type}
      filter={sp.filter}
      q={sp.q}
      retainerMonth={canManage(user) ? month : undefined}
      retainersCreated={sp.retainers}
      clientIds={scope}
    />
  );
}
