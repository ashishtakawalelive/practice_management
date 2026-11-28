import { Logo } from "@/components/logo";

const ROWS = [
  { t: "GSTR-3B · Oct 2026", s: "Patil Engineering Pvt Ltd", tag: "Filed", solid: true },
  { t: "TDS return · Q2", s: "Bluewave Software Solutions", tag: "Under review", solid: false },
  { t: "3 documents pending", s: "GreenLeaf Organics LLP · reminder sent", tag: "Chasing", solid: false },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-canvas grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <div className="relative flex flex-col justify-between bg-white px-6 py-8 sm:px-14">
        <Logo />
        <div className="page-enter mx-auto w-full max-w-sm py-10">{children}</div>
        <p className="text-xs font-semibold text-muted">© {new Date().getFullYear()} CA ORG Management Tool</p>
      </div>

      <div className="relative hidden border-l border-line bg-[#ededeb] lg:block">
        <div className="flex h-full flex-col justify-center px-16">
          <p className="text-[13px] font-bold tracking-wider text-muted uppercase">Built for CA practices</p>
          <h2 className="mt-4 max-w-lg text-[3rem] leading-[1.02] font-extrabold tracking-[-0.035em] text-ink">
            Every filing. Every client. <span className="underline decoration-[#9c9e9f] decoration-4 underline-offset-8">Zero misses.</span>
          </h2>
          <p className="mt-5 max-w-md text-[16px] font-medium text-[#3d4045]">
            GST, TDS, ITR and ROC deadlines on one grid, maker-checker review, document chasing and billing straight from filed work.
          </p>

          <div className="stagger mt-10 max-w-md space-y-3">
            {ROWS.map((r) => (
              <div key={r.t} className="flex items-center justify-between gap-3 rounded-2xl border border-[#d3d3cf] bg-white px-4 py-3 shadow-card">
                <div>
                  <p className="text-[15px] font-bold text-ink">{r.t}</p>
                  <p className="text-[13px] font-medium text-muted">{r.s}</p>
                </div>
                <span
                  className={
                    r.solid
                      ? "rounded-full bg-[#2b2d31] px-2.5 py-0.5 text-xs font-bold text-white"
                      : "rounded-full bg-[#ededeb] px-2.5 py-0.5 text-xs font-bold text-[#1e2023] ring-1 ring-inset ring-[#c4c5c3]"
                  }
                >
                  {r.tag}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
