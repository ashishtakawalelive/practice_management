import { NOTICE_AUTHORITIES, NOTICE_STATUS_LABEL } from "@/lib/constants";
import { isoDate } from "@/lib/dates";
import { Field } from "@/components/ui";
import { SubmitButton } from "@/components/form-bits";

type NoticeLike = {
  clientId?: string;
  authority?: string;
  noticeType?: string;
  reference?: string | null;
  period?: string | null;
  issueDate?: Date;
  responseDue?: Date | null;
  hearingDate?: Date | null;
  amountDemanded?: number | null;
  status?: string;
  assigneeId?: string | null;
  repliedOn?: Date | null;
  outcome?: string | null;
  notes?: string | null;
};

/** Fields for creating and editing a notice (render inside an ActionForm). */
export function NoticeFields({
  notice = {},
  clients,
  users,
  submitLabel,
  full,
}: {
  notice?: NoticeLike;
  clients: { id: string; name: string }[];
  users: { id: string; name: string }[];
  submitLabel: string;
  full?: boolean;
}) {
  return (
    <div className="space-y-3">
      <Field label="Client">
        <select name="clientId" required defaultValue={notice.clientId ?? ""} className="field">
          <option value="">Select a client…</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Authority">
          <select name="authority" defaultValue={notice.authority ?? "GST"} className="field">
            {Object.entries(NOTICE_AUTHORITIES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Notice / section">
          <input name="noticeType" required defaultValue={notice.noticeType} placeholder="ASMT-10, 143(2), DRC-01" className="field" />
        </Field>
        <Field label="DIN / reference">
          <input name="reference" defaultValue={notice.reference ?? ""} className="field font-mono" />
        </Field>
        <Field label="Period / AY">
          <input name="period" defaultValue={notice.period ?? ""} placeholder="FY 2023-24 or AY 2024-25" className="field" />
        </Field>
        <Field label="Issue date">
          <input type="date" name="issueDate" required defaultValue={isoDate(notice.issueDate)} className="field" />
        </Field>
        <Field label="Reply due by">
          <input type="date" name="responseDue" defaultValue={isoDate(notice.responseDue)} className="field" />
        </Field>
        <Field label="Hearing date">
          <input type="date" name="hearingDate" defaultValue={isoDate(notice.hearingDate)} className="field" />
        </Field>
        <Field label="Amount demanded (₹)">
          <input type="number" name="amountDemanded" min={0} step="0.01" defaultValue={notice.amountDemanded ?? ""} className="field" />
        </Field>
        <Field label="Status">
          <select name="status" defaultValue={notice.status ?? "RECEIVED"} className="field">
            {Object.entries(NOTICE_STATUS_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Handled by">
          <select name="assigneeId" defaultValue={notice.assigneeId ?? ""} className="field">
            <option value="">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </Field>
        {full && (
          <Field label="Replied on" className="col-span-2">
            <input type="date" name="repliedOn" defaultValue={isoDate(notice.repliedOn)} className="field" />
          </Field>
        )}
      </div>
      {full && (
        <Field label="Outcome">
          <input name="outcome" defaultValue={notice.outcome ?? ""} placeholder="e.g. Dropped, demand reduced to ₹…" className="field" />
        </Field>
      )}
      <Field label="Notes">
        <textarea name="notes" rows={3} defaultValue={notice.notes ?? ""} className="field" />
      </Field>
      <SubmitButton className="w-full">{submitLabel}</SubmitButton>
    </div>
  );
}
