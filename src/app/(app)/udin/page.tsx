import Link from "next/link";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { clientScope } from "@/lib/scope";
import { formatDate, isoDate, todayIST } from "@/lib/dates";
import { Card, CardHeader, EmptyState, Field, PageHeader, Table, Td, Th } from "@/components/ui";
import { ActionForm, SubmitButton, ConfirmButton } from "@/components/form-bits";
import { addUdin, deleteUdin } from "../registers/actions";

export const metadata = { title: "UDIN register" };

const UDIN_TYPES: Record<string, string> = {
  AUDIT_REPORT: "Audit report",
  TAX_AUDIT: "Tax audit report",
  GST_AUDIT: "GST audit / reconciliation",
  CERTIFICATE: "Certificate",
  OTHER: "Other",
};

export default async function UdinPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const scope = await clientScope(user);
  const { q } = await searchParams;
  const [udins, clients, users] = await Promise.all([
    db.udin.findMany({
      where: {
        orgId: user.orgId,
        ...(scope ? { AND: [{ OR: [{ clientId: null }, { clientId: { in: scope } }] }] } : {}),
        ...(q ? { OR: [{ udin: { contains: q, mode: "insensitive" as const } }, { client: { name: { contains: q, mode: "insensitive" as const } } }, { description: { contains: q, mode: "insensitive" as const } }] } : {}),
      },
      include: { client: true, signedBy: true, task: { include: { complianceType: true } } },
      orderBy: { documentDate: "desc" },
    }),
    db.client.findMany({ where: { orgId: user.orgId, active: true, ...(scope ? { id: { in: scope } } : {}) }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.user.findMany({ where: { orgId: user.orgId, active: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <>
      <PageHeader
        title="UDIN register"
        subtitle="Every certificate and report signed by the firm, with its UDIN."
        actions={
          <form>
            <input name="q" defaultValue={q} placeholder="Search UDIN, client, description" className="field h-9 w-72" />
          </form>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <Card>
          {udins.length === 0 ? (
            <EmptyState title={q ? "No matches" : "No UDINs recorded yet"} />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>UDIN</Th>
                  <Th>Document</Th>
                  <Th>Client</Th>
                  <Th>Date</Th>
                  <Th>Signed by</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {udins.map((u) => (
                  <tr key={u.id} className="hover:bg-canvas/50">
                    <Td className="font-mono text-xs font-semibold">{u.udin}</Td>
                    <Td className="text-sm">
                      {UDIN_TYPES[u.documentType] ?? u.documentType}
                      {u.description && <p className="text-xs text-muted">{u.description}</p>}
                      {u.task && (
                        <Link href={`/compliance/tasks/${u.task.id}`} className="text-xs text-brand-700 hover:underline">
                          {u.task.complianceType.name} {u.task.periodLabel}
                        </Link>
                      )}
                    </Td>
                    <Td className="text-sm">{u.client ? <Link href={`/clients/${u.client.id}`} className="hover:underline">{u.client.name}</Link> : "—"}</Td>
                    <Td className="text-sm whitespace-nowrap">{formatDate(u.documentDate)}</Td>
                    <Td className="text-sm">{u.signedBy.name}</Td>
                    <Td className="text-right">
                      {canManage(user) && (
                        <form action={deleteUdin.bind(null, u.id)}>
                          <ConfirmButton message={`Remove UDIN ${u.udin} from the register?`} className="text-xs text-muted hover:text-red-700">
                            Remove
                          </ConfirmButton>
                        </form>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
        <Card className="self-start">
          <CardHeader title="Record UDIN" />
          <ActionForm action={addUdin} resetOnSuccess className="space-y-3 p-4">
            <Field label="UDIN" hint="18 characters, generated on the ICAI UDIN portal">
              <input name="udin" required maxLength={18} className="field font-mono uppercase" />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Document type">
                <select name="documentType" className="field">
                  {Object.entries(UDIN_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Document date">
                <input type="date" name="documentDate" required defaultValue={isoDate(todayIST())} className="field" />
              </Field>
            </div>
            <Field label="Client">
              <select name="clientId" className="field">
                <option value="">—</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Signed by">
              <select name="signedById" defaultValue={users.find((u) => u.role === "MANAGER")?.id} className="field">
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                    {u.designation ? ` (${u.designation})` : ""}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Description">
              <input name="description" placeholder="e.g. Net worth certificate for visa" className="field" />
            </Field>
            <SubmitButton className="w-full">Record UDIN</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
