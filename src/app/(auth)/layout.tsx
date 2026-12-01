import { BellRing, FileCheck2, ShieldCheck, Users } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemePicker } from "@/components/theme-picker";
import { APP_NAME } from "@/lib/constants";

/* A miniature filing-status grid: what the firm sees the moment it signs in. */
const GRID = [
  { client: "Patil Engineering", cells: ["filed", "filed", "review", "open"] },
  { client: "Bluewave Software", cells: ["filed", "review", "open", "na"] },
  { client: "GreenLeaf Organics", cells: ["filed", "docs", "overdue", "open"] },
  { client: "Mehta Textiles", cells: ["filed", "filed", "filed", "na"] },
];
const COLS = ["GSTR-1", "GSTR-3B", "TDS", "ROC"];
const CELL: Record<string, { label: string; cls: string }> = {
  filed: { label: "Filed", cls: "bg-brand-600 text-white" },
  review: { label: "Review", cls: "bg-brand-100 text-brand-800" },
  docs: { label: "Docs", cls: "bg-white text-slate-800 ring-1 ring-inset ring-slate-300" },
  open: { label: "Open", cls: "bg-slate-100 text-slate-600" },
  overdue: { label: "Overdue", cls: "bg-red-100 text-red-700" },
  na: { label: "—", cls: "text-slate-400" },
};

const FEATURES = [
  { icon: FileCheck2, title: "Every due date, generated", text: "GST, TDS, ITR and ROC tasks per client, every period." },
  { icon: ShieldCheck, title: "Maker-checker review", text: "Nothing is marked filed without an ARN or acknowledgement." },
  { icon: BellRing, title: "Document chasing", text: "One-click WhatsApp and email reminders to clients." },
  { icon: Users, title: "Team and billing", text: "Leave, workload and GST invoices from filed work." },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      {/* Form side */}
      <div className="relative flex flex-col px-6 py-6 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemePicker />
        </div>
        <div className="page-enter mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">{children}</div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-muted">
          <span>© {new Date().getFullYear()} {APP_NAME}</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> Data hosted in India (Mumbai)
          </span>
        </div>
      </div>

      {/* Brand side: light, on the lavender canvas */}
      <div className="relative hidden border-l border-line bg-canvas lg:block">
        <div className="relative flex h-full flex-col justify-center px-12 py-14 xl:px-20">
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold tracking-wider text-[var(--b-700)] uppercase ring-1 ring-[var(--b-200)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--b-600)]" /> Built for CA practices
          </span>
          <h2 className="font-display mt-5 max-w-xl text-[2.75rem] leading-[1.05] font-bold text-ink xl:text-[3.1rem]">
            Every filing. Every client.{" "}
            <span className="text-[var(--b-600)]">Zero misses.</span>
          </h2>
          <p className="mt-4 max-w-lg text-[16px] leading-relaxed font-medium text-muted">
            One workspace for your practice — compliance calendar, review, document chasing, team availability and GST billing.
          </p>

          {/* Product preview */}
          <div className="stagger mt-9 max-w-xl">
            <div className="rounded-[var(--radius-bento)] border border-line bg-white p-4 shadow-card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[13px] font-bold text-ink">Filing status · November 2026</p>
                  <p className="text-xs font-medium text-muted">4 clients · 13 filings due</p>
                </div>
                <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 ring-1 ring-inset ring-brand-200">69% done</span>
              </div>
              <div className="mt-3 overflow-hidden rounded-xl border border-line">
                <table className="w-full table-fixed text-left text-xs">
                  <thead className="bg-canvas text-[11px] font-bold tracking-wide text-muted uppercase">
                    <tr>
                      <th className="w-[34%] px-3 py-2">Client</th>
                      {COLS.map((c) => (
                        <th key={c} className="px-1.5 py-2 text-center">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {GRID.map((r) => (
                      <tr key={r.client} className="border-t border-line">
                        <td className="truncate px-3 py-2 font-bold text-ink">{r.client}</td>
                        {r.cells.map((c, i) => (
                          <td key={i} className="px-1.5 py-1.5 text-center">
                            <span className={`inline-block min-w-[3.6rem] rounded-md px-1.5 py-1 text-[11px] font-bold ${CELL[c].cls}`}>{CELL[c].label}</span>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="mt-9 grid max-w-xl grid-cols-2 gap-x-6 gap-y-5">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[var(--b-600)] ring-1 ring-[var(--b-200)]">
                  <f.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">{f.title}</p>
                  <p className="mt-0.5 text-[13px] leading-snug font-medium text-muted">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
