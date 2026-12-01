/*
 * One miniature screen per chapter. Each is drawn from the step number (0-based), so scrolling the steps
 * plays the screen forwards and backwards. Names and figures are made-up demo data.
 */
import type { CSSProperties, ReactNode } from "react";
import { Bell, Check, FileText, Mail, MessageCircle, Palette, Plus, Search, Settings, Upload } from "lucide-react";
import type { SceneId } from "./content";

const on = (when: boolean, extra = "") => `${extra} ${when ? "is-on" : ""}`;
const vars = (v: Record<string, string | number>) => v as CSSProperties;

function Window({ path, children }: { path: string; children: ReactNode }) {
  return (
    <div className="g-window">
      <div className="g-bar">
        <i /> <i /> <i />
        <span>{path}</span>
      </div>
      <div className="g-body">{children}</div>
    </div>
  );
}

function Row({ lit, done, label, right, i = 0 }: { lit?: boolean; done?: boolean; label: ReactNode; right?: ReactNode; i?: number }) {
  return (
    <div className={`g-row ${lit ? "is-on" : ""} ${done ? "is-done" : ""}`} style={vars({ "--i": i })}>
      <span className="g-tick">{done && <Check size={11} strokeWidth={4} />}</span>
      <span className="g-grow">{label}</span>
      {right}
    </div>
  );
}

const Pill = ({ children, solid, red }: { children: ReactNode; solid?: boolean; red?: boolean }) => (
  <span className={`g-pill ${solid ? "is-solid" : ""} ${red ? "is-red" : ""}`}>{children}</span>
);

const Field = ({ label, value, filled }: { label: string; value: string; filled: boolean }) => (
  <div className={on(filled, "g-field")}>
    <small>{label}</small>
    <b>{value}</b>
  </div>
);

const Button = ({ children, pressed }: { children: ReactNode; pressed?: boolean }) => <span className={on(!!pressed, "g-btn squash")}>{children}</span>;

function Navigate({ step }: { step: number }) {
  const sections = ["Home", "Compliance", "Clients", "Billing", "Reports"];
  const current = step >= 1 ? 1 : 0;
  return (
    <Window path="/dashboard">
      <div className="g-nav">
        {sections.map((s, i) => (
          <span key={s} className={on(i === current)}>{s}</span>
        ))}
      </div>
      <div className="g-tools">
        <span className={on(step === 2, "g-search")}><Search size={13} /> Search… <kbd>Ctrl K</kbd></span>
        <span className={on(step === 3, "g-btn")}><Plus size={13} /> New</span>
        <span className={on(step === 3, "g-icon")}><Bell size={14} /></span>
        <span className={on(step === 3, "g-icon")}><Palette size={14} /></span>
        <span className="g-icon"><Settings size={14} /></span>
      </div>
      {step === 0 && (
        <div className="g-stack">
          <h4>Good morning, Neha</h4>
          <p>9 filings are past due. Clear those first.</p>
          <div className="g-stats">
            <div><b className="g-red">9</b>Overdue</div>
            <div><b>7</b>Due in 14 days</div>
            <div><b>15</b>Docs pending</div>
          </div>
        </div>
      )}
      {step === 1 && (
        <div className="g-stack">
          <div className="g-tabs"><span className="is-on">Filing status</span><span>Calendar</span><span>Pending documents</span><span>Notices</span></div>
          <Row i={0} label="Patil Engineering" right={<Pill>GSTR-3B</Pill>} />
          <Row i={1} label="Bluewave Software" right={<Pill>GSTR-1</Pill>} />
          <Row i={2} label="Mehta Textiles" right={<Pill>TDS</Pill>} />
        </div>
      )}
      {step === 2 && (
        <div className="g-stack g-palette">
          <div className="g-typing"><Search size={13} /><span>patil</span></div>
          <Row i={0} lit label="Patil Engineering Pvt Ltd" right={<small>Open client</small>} />
          <Row i={1} label="New tax invoice" right={<small>Action</small>} />
        </div>
      )}
      {step >= 3 && (
        <div className="g-menu">
          {["Tax invoice", "Quotation", "Issue / task", "Client", "Leave / OOO / WFH"].map((t, i) => (
            <span key={t} style={vars({ "--i": i })}>{t}</span>
          ))}
        </div>
      )}
    </Window>
  );
}

function Firm({ step }: { step: number }) {
  return (
    <Window path={step >= 3 ? "/team" : "/settings"}>
      {step < 3 ? (
        <div className="g-stack">
          <div className="g-grid2">
            <Field label="Display name" value="Sharma & Associates" filled />
            <Field label="State" value="Maharashtra" filled />
            <Field label="GSTIN" value="27ABCDE1234F1Z5" filled />
            <Field label="UPI ID" value="sharma@bank" filled={step >= 1} />
            <Field label="Invoice prefix" value="INV/26-27" filled={step >= 1} />
            <Field label="Casual · Sick · Earned" value="8 · 7 · 15" filled={step >= 2} />
          </div>
          <div className={on(step >= 2, "g-switch")}><i /> Staff see only their clients</div>
          <Button pressed>Save settings</Button>
        </div>
      ) : (
        <div className="g-stack">
          <h4>Team</h4>
          <Row i={0} done label="Neha Kulkarni" right={<Pill solid>Manager</Pill>} />
          <Row i={1} done label="Priya Desai" right={<Pill>Staff</Pill>} />
          <Row i={2} lit done label="Aman Joshi · Article Assistant" right={<Pill>New</Pill>} />
          <Button pressed><Plus size={13} /> Add member</Button>
        </div>
      )}
    </Window>
  );
}

function Clients({ step }: { step: number }) {
  return (
    <Window path={step >= 2 ? "/clients/patil" : step === 1 ? "/clients/import" : "/clients"}>
      {step === 0 && (
        <div className="g-stack">
          <h4>Add client</h4>
          <Field label="Client / business name" value="Patil Engineering Pvt Ltd" filled />
          <div className="g-grid2">
            <Field label="PAN" value="ABCDE1234F" filled />
            <Field label="Phone" value="98xxxxxx10" filled />
          </div>
          <Field label="GSTIN" value="27ABCDE1234F1Z5 → Maharashtra" filled />
          <Button pressed>Add client</Button>
        </div>
      )}
      {step === 1 && (
        <div className="g-stack">
          <div className="g-drop"><Upload size={18} /> clients.xlsx</div>
          {["Patil Engineering", "Bluewave Software", "GreenLeaf Organics"].map((n, i) => (
            <Row key={n} i={i} done label={n} right={<Pill>Imported</Pill>} />
          ))}
          <Row i={3} label="Mehta Textiles (already present)" right={<Pill>Skipped</Pill>} />
        </div>
      )}
      {step === 2 && (
        <div className="g-stack">
          <h4>Documents &amp; KYC</h4>
          <Row i={0} done label={<><FileText size={13} /> Engagement letter.pdf</>} />
          <Row i={1} done label={<><FileText size={13} /> PAN.pdf</>} />
          <Row i={2} lit label={<><FileText size={13} /> Address proof.pdf</>} right={<Pill red>Expires soon</Pill>} />
        </div>
      )}
      {step >= 3 && (
        <div className="g-stack">
          <h4>Client portal access</h4>
          <Field label="Contact" value="Suresh Patil" filled />
          <Field label="Email" value="accounts@patil.example" filled />
          <Field label="Temporary password" value="••••••••••" filled />
          <Button pressed>Give access</Button>
        </div>
      )}
    </Window>
  );
}

const GRID_CLIENTS = ["Patil Engg.", "Bluewave", "GreenLeaf", "Mehta Tex."];
const GRID_COLS = ["TDS", "GSTR-1", "GSTR-3B"];

function Compliance({ step }: { step: number }) {
  const state = (r: number, c: number) => {
    if (step < 3) return ["NS", ""];
    return [["✓", "solid"], ["UR", "mid"], ["IP", "soft"], ["DP", "dash"], ["NS", ""], ["✓", "solid"]][(r * 2 + c) % 6];
  };
  return (
    <Window path={step === 0 || step === 4 ? "/compliance/setup" : step === 1 ? "/clients/patil" : "/compliance"}>
      {step === 0 && (
        <div className="g-stack">
          {[["GSTR-1", "11th, next month"], ["GSTR-3B", "20th, next month"], ["TDS payment", "7th, next month"], ["Income tax return", "31 July"]].map(([n, d], i) => (
            <Row key={n} i={i} lit={i === 1} label={n} right={<small>{d}</small>} />
          ))}
        </div>
      )}
      {step === 1 && (
        <div className="g-stack">
          <h4>Applicable compliances</h4>
          {["GSTR-1", "GSTR-3B", "TDS payment"].map((n, i) => (
            <Row key={n} i={i} done label={n} right={<><Pill>PD makes</Pill><Pill>NK checks</Pill></>} />
          ))}
          <Row i={3} label="Tax audit" />
          <Button pressed>Save compliances</Button>
        </div>
      )}
      {(step === 2 || step === 3) && (
        <div className="g-stack">
          <div className="g-split"><h4>December 2026</h4><Button pressed={step === 2}>Generate tasks</Button></div>
          <div className="g-matrix">
            <span />
            {GRID_COLS.map((c) => <small key={c}>{c}</small>)}
            {GRID_CLIENTS.map((name, r) => (
              <div key={name} className="g-contents">
                <small className="g-left">{name}</small>
                {GRID_COLS.map((c, i) => {
                  const [label, tone] = state(r, i);
                  return (
                    <span key={c + step} className={`g-cell ${tone} ${step === 3 && r === 2 && i === 0 ? "late" : ""}`} style={vars({ "--i": r + i })}>{label}</span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
      {step >= 4 && (
        <div className="g-stack">
          <h4>Deadline extension · GSTR-3B</h4>
          <div className="g-move"><span className="g-old">20 Dec</span><span className="g-arrow">→</span><span className="g-new">24 Dec</span></div>
          <p>4 tasks moved to the new date.</p>
          <Button pressed>Extend</Button>
        </div>
      )}
    </Window>
  );
}

const DOCS = ["Purchase register", "GSTR-2B reconciliation", "Bank statement"];

function Documents({ step }: { step: number }) {
  const received = step >= 3 ? 3 : 0;
  return (
    <Window path="/documents">
      <div className="g-stack">
        <div className="g-split">
          <h4>Patil Engineering</h4>
          <Pill solid={received === 3}>{3 - received} pending</Pill>
        </div>
        {DOCS.map((d, i) => (
          <Row key={d} i={i} done={i < received} lit={step === 1 && i === 2} label={d} right={<small>{i < received ? "received" : step >= 2 ? "reminded 1×" : "waiting"}</small>} />
        ))}
        {step === 2 && (
          <div className="g-send">
            <Button pressed><MessageCircle size={13} className="g-plane" /> WhatsApp all</Button>
            <Button><Mail size={13} /> Email all</Button>
            <div className="g-bubble">Dear Suresh, to complete your filings on time we still need: 1. Purchase register…</div>
          </div>
        )}
        {step >= 3 && <p className="g-note"><Check size={14} /> All in. The task moves on from Docs pending.</p>}
      </div>
    </Window>
  );
}

function Portal({ step }: { step: number }) {
  return (
    <Window path={step === 0 ? "/portal/login" : "/portal"}>
      {step === 0 && (
        <div className="g-stack">
          <h4>Client portal sign in</h4>
          <Field label="Email" value="accounts@patil.example" filled />
          <Field label="Password" value="••••••••••" filled />
          <Button pressed>Sign in</Button>
        </div>
      )}
      {step === 1 && (
        <div className="g-stack">
          <h4>Documents we need from you</h4>
          {DOCS.map((d, i) => (
            <Row key={d} i={i} done={i < 2} lit={i === 2} label={d} right={<Pill solid={i < 2}>{i < 2 ? "Received" : "Upload"}</Pill>} />
          ))}
          <div className="g-flight">
            <span className="g-fx"><span className="g-fy"><FileText size={22} /></span></span>
            <Upload size={20} className="g-target" />
          </div>
        </div>
      )}
      {step >= 2 && (
        <div className="g-stack">
          <h4>Your filings</h4>
          <Row i={0} done label="GSTR-1 · Nov 2026" right={<Pill solid>Filed</Pill>} />
          <Row i={1} label="GSTR-3B · Nov 2026" right={<Pill>In progress</Pill>} />
          <h4>Invoices</h4>
          <Row i={2} lit label="INV-0042" right={<Pill>₹4,130 due</Pill>} />
        </div>
      )}
    </Window>
  );
}

function Work({ step }: { step: number }) {
  const checks = ["Reconcile ITC with GSTR-2B", "Check RCM liability", "Match output tax with GSTR-1", "Client approved tax payable"];
  const ticked = step === 0 ? 0 : step === 1 ? 3 : 4;
  return (
    <Window path="/compliance/tasks/gstr-3b">
      <div className="g-stack">
        <Ladder at={step >= 3 ? 3 : 2} />
        <div className="g-split"><h4>Checklist · {ticked}/4</h4></div>
        <div className="g-meter"><i style={vars({ "--v": ticked / 4 })} /></div>
        {checks.map((c, i) => <Row key={c} i={i} done={i < ticked} label={c} />)}
        {step === 2 && <div className="g-split g-timer"><span><b>1h 30m</b> billable</span><Button pressed>Log</Button></div>}
        {step >= 3 && <Button pressed>Submit for review</Button>}
      </div>
    </Window>
  );
}

function Ladder({ at }: { at: number }) {
  return (
    <div className="g-ladder">
      {["Not started", "Docs", "In progress", "Review", "Filed"].map((l, i) => (
        <span key={l} className={on(i <= at)}>{l}</span>
      ))}
    </div>
  );
}

function Review({ step }: { step: number }) {
  return (
    <Window path="/compliance/tasks/gstr-3b">
      <div className="g-stack">
        <Ladder at={step >= 3 ? 4 : step === 1 ? 2 : 3} />
        {step === 0 && (
          <>
            <div className="g-toast"><Bell size={14} /> Review needed: GSTR-3B · Patil Engineering</div>
            <Row i={0} done label="Checklist complete" />
            <Row i={1} done label="Documents received" />
            <Row i={2} done label="1h 30m logged by Priya" />
          </>
        )}
        {step === 1 && (
          <>
            <Field label="What needs fixing?" value="ITC differs from 2B by ₹1,240" filled />
            <Button pressed>Send back to preparer</Button>
          </>
        )}
        {step === 2 && (
          <>
            <Field label="ARN / acknowledgement no." value="AA2712260000000" filled />
            <div className="g-drop"><Upload size={18} /> acknowledgement.pdf</div>
          </>
        )}
        {step >= 3 && (
          <div className="g-filed">
            <span className="g-burst">
              <Check size={30} strokeWidth={3.5} />
              {Array.from({ length: 12 }, (_, i) => <i key={i} style={vars({ "--a": `${i * 30}deg`, "--i": i })} />)}
            </span>
            <b>Filed</b>
            <small>Approved by Neha. Fee ₹2,000 ready to bill.</small>
          </div>
        )}
      </div>
    </Window>
  );
}

function Billing({ step }: { step: number }) {
  return (
    <Window path={step === 0 ? "/clients/patil" : step === 5 ? "/invoices" : "/invoices/INV-0042"}>
      {step === 0 && (
        <div className="g-stack">
          <h4>Filed, not yet billed · 2</h4>
          <Row i={0} done label="GSTR-1 · Nov 2026" right={<b>₹1,500</b>} />
          <Row i={1} done label="GSTR-3B · Nov 2026" right={<b>₹2,000</b>} />
          <Button pressed>Create invoice (₹3,500 + GST)</Button>
        </div>
      )}
      {step >= 1 && step <= 4 && (
        <div className="g-paper">
          <div className="g-split"><h4>{step === 4 ? "Credit note CN-0003" : "Tax invoice INV-0042"}</h4><Pill solid={step === 3}>{step === 3 ? "Paid" : step === 1 ? "Draft" : "Sent"}</Pill></div>
          <Row i={0} label="Compliance services" right={<b>₹3,500.00</b>} />
          <Row i={1} label="CGST 9% + SGST 9%" right={<b>₹630.00</b>} />
          <div className="g-total"><span>Total</span><b>₹4,130.00</b></div>
          {step === 2 && <p className="g-note">Four thousand one hundred thirty rupees only</p>}
          {step === 3 && <div className="g-toast"><Check size={14} /> Payment of ₹4,130 recorded · UPI</div>}
          {step === 4 && <Button pressed>Issue credit note</Button>}
          {step === 3 && <span className="g-stamp">PAID</span>}
        </div>
      )}
      {step >= 5 && (
        <div className="g-stack">
          <h4>GST sales register</h4>
          <Field label="Month" value="November 2026" filled />
          <div className="g-split"><Button pressed>Invoice-wise (CSV)</Button><Button>HSN summary (CSV)</Button></div>
          <Row i={0} done label="gst-register-2026-11.csv" />
        </div>
      )}
    </Window>
  );
}

function Registers({ step }: { step: number }) {
  return (
    <Window path={["/notices", "/dsc", "/udin", "/compliance/calendar"][Math.min(step, 3)]}>
      {step === 0 && (
        <div className="g-stack">
          <h4>ASMT-10 · Mehta Textiles</h4>
          <div className="g-grid2">
            <Field label="Reply due" value="14 Dec" filled />
            <Field label="Hearing" value="22 Dec" filled />
          </div>
          <Row i={0} done label="Notice.pdf" right={<Pill>Notice</Pill>} />
          <Row i={1} lit label="Reply-draft.pdf" right={<Pill>Reply</Pill>} />
        </div>
      )}
      {step === 1 && (
        <div className="g-stack">
          <h4>DSC tracker</h4>
          <Row i={0} lit label="Suresh Patil (Director)" right={<Pill red>12 days</Pill>} />
          <Row i={1} label="R. Mehta" right={<Pill>214 days</Pill>} />
          <Row i={2} label="A. Rao" right={<Pill>388 days</Pill>} />
        </div>
      )}
      {step === 2 && (
        <div className="g-stack">
          <h4>Record UDIN</h4>
          <Field label="UDIN · 18 characters" value="26123456ABCDEF1234" filled />
          <Field label="Document type" value="Tax audit report" filled />
          <Button pressed>Record UDIN</Button>
        </div>
      )}
      {step >= 3 && (
        <div className="g-cal">
          {Array.from({ length: 28 }, (_, i) => {
            const d = i + 1;
            const mark = [7, 11, 20].includes(d) ? "filing" : [14, 22].includes(d) ? "notice" : "";
            return <span key={d} className={mark} style={vars({ "--i": i % 7 })}>{d}</span>;
          })}
        </div>
      )}
    </Window>
  );
}

function People({ step }: { step: number }) {
  const days = ["M", "T", "W", "T", "F", "S"];
  const rows = [
    ["Neha", "", "", "W", "", "", ""],
    ["Priya", "", "L", "L", "", "", ""],
    ["Aman", "O", "", "", "", "W", ""],
  ];
  return (
    <Window path="/availability">
      <div className="g-stack">
        <div className="g-week">
          <span />
          {days.map((d, i) => <small key={i} className={step === 2 && i >= 3 ? "blocked" : ""}>{d}</small>)}
          {rows.map(([name, ...cells], r) => (
            <div key={name} className="g-contents">
              <small className="g-left">{name}</small>
              {cells.map((c, i) => (
                <span key={i} className={`g-cell ${c ? (c === "L" ? (step >= 1 ? "solid" : "dash") : "soft") : ""} ${step === 2 && i >= 3 ? "blocked" : ""}`} style={vars({ "--i": r + i })}>{c}</span>
              ))}
            </div>
          ))}
        </div>
        {step === 0 && <><Field label="Status · Leave type" value="Leave · Casual, Tue to Wed" filled /><Button pressed>Save</Button></>}
        {step === 1 && <div className="g-split"><span>Priya · 2 days casual</span><Button pressed>Approve</Button></div>}
        {step === 2 && <p className="g-note">Thu to Sat blocked: GSTR-3B week</p>}
        {step >= 3 && <Row i={0} done label="availability-2026-12.csv" />}
      </div>
    </Window>
  );
}

function Projects({ step }: { step: number }) {
  const cols = step >= 3 ? ["To Do", "Doing", "Partner check", "Done"] : ["To Do", "In Progress", "Done"];
  const card = (key: string, title: string, moving = false) => (
    <div className={on(moving, "g-card")} key={key}><small>{key}</small>{title}</div>
  );
  return (
    <Window path={step === 2 ? "/projects/AUD/backlog" : "/projects/AUD/board"}>
      <div className="g-stack">
        <div className="g-split"><h4>Statutory audit FY 26-27</h4><Pill solid>{step === 2 ? "Sprint 1" : "AUD"}</Pill></div>
        <div className="g-board" style={vars({ "--cols": cols.length })}>
          {cols.map((c, i) => (
            <div key={c}>
              <b>{c}</b>
              {i === 0 && card("AUD-3", "Stock count")}
              {i === 0 && step === 0 && card("AUD-4", "Ledger scrutiny")}
              {i === (step >= 1 ? 1 : 0) && card("AUD-1", "Bank confirmations", step === 1)}
              {i === cols.length - 1 && card("AUD-2", "Engagement letter")}
            </div>
          ))}
        </div>
        {step === 2 && <div className="g-meter"><i style={vars({ "--v": 0.6 })} /></div>}
      </div>
    </Window>
  );
}

function Reports({ step }: { step: number }) {
  const sets = [
    [["Priya", 0.9], ["Aman", 0.55], ["Kiran", 0.3], ["Neha", 0.65]],
    [["Patil Engg.", 0.8], ["Bluewave", 0.62], ["GreenLeaf", 0.35], ["Mehta Tex.", 0.5]],
  ] as const;
  return (
    <Window path={["/reports/workload", "/reports/profitability", "/audit"][Math.min(step, 2)]}>
      {step < 2 ? (
        <div className="g-stack">
          <h4>{step === 0 ? "Open work per person" : "Margin by client"}</h4>
          {sets[step === 0 ? 0 : 1].map(([n, v], i) => (
            <div key={n} className="g-barline" style={vars({ "--i": i })}>
              <small>{n}</small>
              <div className="g-meter"><i style={vars({ "--v": v })} /></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="g-stack">
          <h4>Audit log</h4>
          <Row i={0} done label="Neha filed GSTR-3B · Patil Engineering" />
          <Row i={1} done label="Priya submitted it for review" />
          <Row i={2} done label="Neha recorded a payment on INV-0042" />
          <Row i={3} done label="Neha changed firm settings" />
        </div>
      )}
    </Window>
  );
}

const SCENES: Record<SceneId, (p: { step: number }) => ReactNode> = {
  navigate: Navigate,
  firm: Firm,
  clients: Clients,
  compliance: Compliance,
  documents: Documents,
  work: Work,
  review: Review,
  billing: Billing,
  registers: Registers,
  people: People,
  projects: Projects,
  reports: Reports,
  portal: Portal,
};

export function Scene({ id, step }: { id: SceneId; step: number }) {
  const S = SCENES[id];
  return (
    <div className="g-scene" aria-hidden="true">
      <S step={step} />
    </div>
  );
}
