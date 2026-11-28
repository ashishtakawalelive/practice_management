"use client";

import { useActionState } from "react";
import Link from "next/link";
import { importClients, type ImportResult } from "../actions";
import { SubmitButton } from "@/components/form-bits";

export function ImportForm() {
  const [state, action] = useActionState<ImportResult, FormData>(importClients, undefined);
  return (
    <div className="space-y-4">
      <form action={action} className="flex flex-wrap items-center gap-3">
        <input
          type="file"
          name="file"
          accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          required
          className="text-sm file:mr-3 file:rounded-full file:border file:border-line file:bg-white file:px-4 file:py-2 file:text-sm file:font-bold"
        />
        <SubmitButton pendingText="Importing…">Import clients</SubmitButton>
      </form>
      {state?.error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{state.error}</p>}
      {state?.created != null && (
        <div className="rounded-xl border border-line bg-[var(--n-50)] p-4">
          <p className="text-[15px] font-extrabold">
            {state.created} client{state.created === 1 ? "" : "s"} imported
            {state.skipped?.length ? `, ${state.skipped.length} skipped` : ""}.
          </p>
          {state.created > 0 && (
            <Link href="/clients" className="text-sm font-bold underline">
              View clients
            </Link>
          )}
          {!!state.skipped?.length && (
            <ul className="mt-3 max-h-72 space-y-1 overflow-y-auto text-sm">
              {state.skipped.map((s) => (
                <li key={s.row}>
                  <span className="font-mono text-xs text-muted">Row {s.row}</span> <span className="font-bold">{s.name}</span> — <span className="text-muted">{s.reason}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
