import Link from "next/link";
import { assertClientVisible, clientScope } from "@/lib/scope";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { NOTICE_AUTHORITIES, NOTICE_STATUS_LABEL } from "@/lib/constants";
import { formatDate, formatDateTime, todayIST } from "@/lib/dates";
import { formatINR } from "@/lib/gst";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/form-bits";
import { NoticeFields } from "../notice-form";
import { saveNotice, uploadNoticeFile, deleteNotice } from "../actions";
import { deleteAttachment } from "../../compliance/actions";

export const metadata = { title: "Notice" };

export default async function NoticePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const scope = await clientScope(user);
  const notice = await db.notice.findFirst({
    where: { id, orgId: user.orgId },
    include: { client: true, assignee: true, attachments: { select: { id: true, fileName: true, size: true, category: true, createdAt: true, uploadedBy: { select: { name: true } } }, orderBy: { createdAt: "desc" } } },
  });
  if (!notice) notFound();
  assertClientVisible(scope, notice.clientId);
  const [clients, users, history] = await Promise.all([
    db.client.findMany({ where: { orgId: user.orgId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.user.findMany({ where: { orgId: user.orgId, active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.auditLog.findMany({ where: { orgId: user.orgId, entity: "Notice", entityId: notice.id }, include: { actor: true }, orderBy: { createdAt: "desc" } }),
  ]);
  const today = todayIST();
  const late = notice.status !== "CLOSED" && notice.status !== "REPLIED" && notice.responseDue && notice.responseDue < today;
  const daysLeft = notice.responseDue ? Math.round((notice.responseDue.getTime() - today.getTime()) / 86400000) : null;

  return (
    <>
      <PageHeader
        breadcrumb={
          <Link href="/notices" className="hover:underline">
            Notices
          </Link>
        }
        title={`${notice.noticeType} · ${notice.client.name}`}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            {NOTICE_AUTHORITIES[notice.authority]}
            {notice.reference && <span className="font-mono">DIN {notice.reference}</span>}
            <Badge tone={notice.status === "CLOSED" ? "green" : "blue"}>{NOTICE_STATUS_LABEL[notice.status]}</Badge>
            {late && <Badge tone="red">Reply overdue</Badge>}
          </span>
        }
        actions={
          canManage(user) && (
            <form action={deleteNotice.bind(null, notice.id)}>
              <ConfirmButton message="Delete this notice and its files?" className="text-sm font-bold text-red-700 hover:underline">
                Delete
              </ConfirmButton>
            </form>
          )
        }
      />
      <div className="stagger focus-group mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card className="px-5 py-4">
          <p className="text-[13px] font-bold tracking-wide text-[var(--n-700)] uppercase">Issued</p>
          <p className="mt-1 text-xl font-extrabold">{formatDate(notice.issueDate)}</p>
        </Card>
        <Card className="px-5 py-4">
          <p className="text-[13px] font-bold tracking-wide text-[var(--n-700)] uppercase">Reply due</p>
          <p className={late ? "mt-1 text-xl font-extrabold text-red-700" : "mt-1 text-xl font-extrabold"}>{formatDate(notice.responseDue)}</p>
          {daysLeft != null && notice.status !== "CLOSED" && <p className="text-[13px] font-semibold text-muted">{daysLeft >= 0 ? `${daysLeft} days left` : `${-daysLeft} days late`}</p>}
        </Card>
        <Card className="px-5 py-4">
          <p className="text-[13px] font-bold tracking-wide text-[var(--n-700)] uppercase">Hearing</p>
          <p className="mt-1 text-xl font-extrabold">{formatDate(notice.hearingDate)}</p>
        </Card>
        <Card className="px-5 py-4">
          <p className="text-[13px] font-bold tracking-wide text-[var(--n-700)] uppercase">Demand</p>
          <p className="mt-1 text-xl font-extrabold">{notice.amountDemanded ? formatINR(notice.amountDemanded) : "—"}</p>
        </Card>
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_420px]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Notice, reply and orders" subtitle="Upload the notice, your reply, acknowledgements and orders." />
            <ul className="divide-y divide-line">
              {notice.attachments.length === 0 && <li className="px-5 py-4 text-sm text-muted">No files yet.</li>}
              {notice.attachments.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                  <FileText className="h-4 w-4 text-muted" />
                  <a href={`/files/${a.id}`} target="_blank" className="flex-1 truncate font-semibold hover:underline">
                    {a.fileName}
                  </a>
                  <Badge>{a.category === "REPLY" ? "Reply" : a.category === "ORDER" ? "Order" : a.category === "NOTICE" ? "Notice" : "Other"}</Badge>
                  <span className="text-xs text-muted">{Math.ceil(a.size / 1024)} KB · {a.uploadedBy?.name ?? "Client (portal)"}</span>
                  <form action={deleteAttachment.bind(null, a.id)}>
                    <ConfirmButton message={`Delete ${a.fileName}?`} className="text-xs font-bold text-muted hover:text-red-700">
                      Delete
                    </ConfirmButton>
                  </form>
                </li>
              ))}
            </ul>
            <ActionForm action={uploadNoticeFile.bind(null, notice.id)} resetOnSuccess className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
              <select name="category" className="field h-9 w-auto py-1 text-sm">
                <option value="NOTICE">Notice</option>
                <option value="REPLY">Reply</option>
                <option value="ORDER">Order</option>
                <option value="OTHER">Other</option>
              </select>
              <input type="file" name="file" accept=".pdf,.png,.jpg,.jpeg,.webp" className="text-sm file:mr-3 file:rounded-full file:border file:border-line file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-bold" />
              <SubmitButton size="sm" variant="secondary" pendingText="Uploading…">
                Upload
              </SubmitButton>
            </ActionForm>
          </Card>
          <Card>
            <CardHeader title="History" />
            <ul className="space-y-2 p-5 text-sm">
              {history.length === 0 && <li className="text-muted">No changes yet.</li>}
              {history.map((h) => (
                <li key={h.id}>
                  <span className="font-bold">{h.actor?.name ?? "System"}</span> <span className="text-muted">{h.summary}</span>
                  <span className="block text-xs text-muted">{formatDateTime(h.createdAt)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <Card className="self-start">
          <CardHeader title="Details" />
          <ActionForm action={saveNotice.bind(null, notice.id)} className="p-5">
            <NoticeFields notice={notice} clients={clients} users={users} submitLabel="Save notice" full />
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
