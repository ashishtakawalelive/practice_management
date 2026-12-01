/*
 * The pictures. Five stops of one filing, then six corners of the office.
 * Each scene plays when its parent has .is-on (see landing.css). Names and figures are made-up demo data.
 */
import type { CSSProperties, ReactNode } from "react";
import { Box, Disc, OnLeft, OnTop, Person, Plant, Platform, Upright } from "./iso";

const i = (v: number) => ({ "--i": v }) as CSSProperties;

/** Objects are drawn a little larger than the grid, so they fill the tile even on a phone. */
function Picture({ children, size = 8 }: { children: ReactNode; size?: 6 | 8 }) {
  const mid = size * 8;
  return (
    <svg viewBox={size === 8 ? "-146 -108 292 276" : "-112 -84 224 206"} className="l-pic" aria-hidden="true">
      <Platform size={size} />
      <g transform={`translate(0 ${mid}) scale(1.18) translate(0 ${-mid})`}>{children}</g>
    </svg>
  );
}

/** 1. The due date pops out of the calendar. */
function CalendarScene() {
  return (
    <Picture>
      <Plant x={0.9} y={5.6} />
      <Box x={0.9} y={1.9} w={6.2} d={0.9} h={5.3} fill="var(--paper)" />
      <OnLeft x={0.9} y={2.8} z={5.3}>
        <rect width="99.2" height="21" fill="var(--b-600)" />
        {[16, 38, 60, 82].map((x) => (
          <rect key={x} x={x} y="-5" width="4" height="13" rx="2" fill="var(--b-900)" />
        ))}
        {Array.from({ length: 24 }, (_, k) => {
          const due = k === 2 || k === 10 || k === 23;
          return <rect key={k} x={8 + (k % 6) * 14.4} y={27 + Math.floor(k / 6) * 13.5} width="10.5" height="9.5" rx="2.5" className={due ? "s-date" : undefined} style={i(k / 6)} fill={due ? "var(--b-400)" : "var(--b-100)"} />;
        })}
        <g className="s-twenty">
          <rect x="13" y="44" width="46" height="42" rx="10" fill="var(--b-600)" />
          <text x="36" y="75" textAnchor="middle" className="l-num" fontSize="27" fill="white">20</text>
        </g>
      </OnLeft>
      <Person x={7} y={5} shirt="var(--b-400)" long className="s-hop" />
    </Picture>
  );
}

/** 2. A reminder flies from the phone to the client. */
function NudgeScene() {
  return (
    <Picture>
      <Box x={0.8} y={2.2} w={3.8} d={0.55} h={6.2} fill="#2c1f38" soft={4} />
      <OnLeft x={0.8} y={2.75} z={6.2}>
        <rect x="4" y="5" width="52.8" height="89" rx="5" fill="#f3ede4" />
        <path d="M9 5h42.8a5 5 0 0 1 5 5v10H4V10a5 5 0 0 1 5-5z" fill="#128c5e" />
        <circle cx="12" cy="12.5" r="3.8" fill="white" />
        <rect x="19" y="10.5" width="20" height="4" rx="2" fill="white" opacity=".85" />
        <rect x="9" y="26" width="28" height="12" rx="4" fill="white" />
        <path d="M14 32h17" stroke="#d9cfc2" strokeWidth="3" strokeLinecap="round" />
        <g className="s-sent">
          <rect x="15" y="44" width="37" height="34" rx="5" fill="var(--chat)" />
          <path d="M20 52h26M20 59h20M20 66h10" stroke="#7fae78" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M35 70.5l2.5 2.5 4.5-5.5M40 73l5-6" fill="none" stroke="#3b9fe0" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      </OnLeft>
      <Person x={6.6} y={4.4} shirt="#e39a4d" skin={1} className="s-hop" />
      <Upright x={3.9} y={3.2} z={4.2}>
        <g className="s-planeX">
          <g className="s-planeY">
            <path d="M-16 -3L18 -15 5 17 0 5z" fill="var(--b-600)" />
            <path d="M18 -15L0 5l-16-8z" fill="var(--b-400)" />
          </g>
        </g>
      </Upright>
      <Upright x={6.6} y={4.4} z={3.5}>
        <g className="s-ping">
          <path d="M-13 -26h26a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H4l-4 6-4-6h-9a6 6 0 0 1-6-6v-10a6 6 0 0 1 6-6z" fill="#25b360" />
          <path d="M0 -21v8M0 -9.5v.5" stroke="white" strokeWidth="4" strokeLinecap="round" />
        </g>
      </Upright>
    </Picture>
  );
}

const sheet = (
  <g>
    <path d="M-13 -16h18l8 8v24h-26z" fill="white" stroke="var(--b-300)" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M-7 -3H7M-7 4H7M-7 11H1" stroke="var(--b-400)" strokeWidth="2.6" strokeLinecap="round" />
  </g>
);

/** 3. Papers fly from the client's phone into the tray. */
function PapersScene() {
  return (
    <Picture>
      <Box x={2.9} y={0.6} w={4.4} d={4.2} h={0.35} fill="var(--b-300)" />
      <Box x={2.9} y={0.6} w={4.4} d={0.35} h={2.3} fill="var(--b-200)" />
      <Box x={2.9} y={0.6} w={0.35} d={4.2} h={2.3} fill="var(--b-200)" />
      {[0, 1, 2].map((k) => (
        <Box key={k} x={3.55 + k * 0.1} y={1.2 + k * 0.08} z={0.4 + k * 0.48} w={3.2} d={3.1} h={0.34} fill="white" soft={1.5} className="s-pile" style={i(k)} />
      ))}
      <Box x={6.95} y={0.6} w={0.35} d={4.2} h={1.7} fill="var(--b-400)" />
      <Box x={2.9} y={4.45} w={4.4} d={0.35} h={1.7} fill="var(--b-400)" />
      <OnLeft x={2.9} y={4.8} z={1.7}>
        <rect x="16" y="7" width="38" height="13" rx="4" fill="white" />
        <path d="M24 13.5h22" stroke="var(--b-400)" strokeWidth="3.5" strokeLinecap="round" />
      </OnLeft>
      <Person x={1.3} y={5.5} shirt="#e39a4d" skin={1} />
      <Box x={2.1} y={6.1} z={0.9} w={1.1} d={0.2} h={1.9} fill="#2c1f38" soft={2.5} />
      <OnLeft x={2.1} y={6.3} z={2.8}><rect x="2.5" y="3.5" width="12.6" height="23" rx="2" fill="var(--b-200)" /></OnLeft>
      {[0, 1, 2].map((k) => (
        <Upright key={k} x={2.7} y={6.1} z={2.8}>
          <g className="s-arcX" style={i(k)}>
            <g className="s-arcY" style={i(k)}>{sheet}</g>
          </g>
        </Upright>
      ))}
    </Picture>
  );
}

/** 4. One person prepares, a second person checks. */
function ReviewScene() {
  return (
    <Picture>
      <Plant x={0.8} y={0.8} />
      <Person x={2.5} y={1.9} z={0.6} shirt="var(--b-400)" long />
      <Person x={6.1} y={1.9} z={0.6} shirt="var(--b-800)" skin={2} className="s-hop" />
      <Box x={1.3} y={3.2} w={0.5} d={2.2} h={1.2} fill="#c39b6f" />
      <Box x={6.5} y={3.2} w={0.5} d={2.2} h={1.2} fill="#c39b6f" />
      <Box x={0.9} y={2.9} w={6.5} d={2.8} h={0.35} z={1.2} fill="#dcb88f" soft={3} />
      <OnTop x={1.3} y={3.2} z={1.55}>
        <g className="s-pass">
          <rect width="27" height="35" rx="3" fill="white" stroke="var(--b-200)" strokeWidth="1.5" />
          {[8, 17, 26].map((y, k) => (
            <g key={y}>
              <rect x="4" y={y - 3} width="6" height="6" rx="1.8" fill="var(--b-600)" className="s-tick" style={i(k)} />
              <path d={`M13 ${y}h10`} stroke="var(--b-300)" strokeWidth="2.6" strokeLinecap="round" />
            </g>
          ))}
        </g>
      </OnTop>
      <Upright x={6.1} y={1.9} z={4.4}>
        <g className="s-badge">
          <path d="M0 -33l18 6.5v13c0 11-7.5 17-18 21-10.5-4-18-10-18-21v-13z" fill="var(--b-600)" />
          <path d="M-8 -13.5l5.5 6L8.5 -19.5" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <circle key={k} cy="-13" r="3.2" fill="var(--b-400)" className="s-spark" style={{ "--a": `${k * 60}deg` } as CSSProperties} />
        ))}
      </Upright>
    </Picture>
  );
}

/** 5. The invoice is stamped and the coins stack up. */
function PaidScene() {
  return (
    <Picture>
      <Plant x={0.9} y={5.2} />
      <Box x={0.9} y={1.9} w={5} d={0.4} h={6.1} fill="white" />
      <OnLeft x={0.9} y={2.3} z={6.1}>
        <rect x="7" y="9" width="28" height="9" rx="3" fill="var(--b-600)" />
        <path d="M8 29h42M8 38h58" stroke="var(--b-200)" strokeWidth="4.5" strokeLinecap="round" />
        <text x="7" y="60" className="l-num" fontSize="17" fill="var(--t-ink)">₹4,130</text>
        <g transform="translate(8 68)" fill="var(--t-ink)">
          <path d="M0 0h8v8H0zM12 0h8v8h-8zM0 12h8v8H0zM12 12h4v4h-4zM16 16h4v4h-4z" />
          <path d="M2.5 2.5h3v3h-3zM14.5 2.5h3v3h-3zM2.5 14.5h3v3h-3z" fill="white" />
        </g>
        <g className="s-stamp">
          <rect x="32" y="64" width="46" height="25" rx="5" fill="white" stroke="var(--b-600)" strokeWidth="4" />
          <text x="55" y="82" textAnchor="middle" className="l-num" fontSize="15" fill="var(--b-600)">PAID</text>
        </g>
      </OnLeft>
      {[0, 1, 2].map((k) => (
        <Disc key={`b${k}`} x={4.7} y={6.2} z={k * 0.5} r={0.82} h={0.42} fill="var(--amber)" className="s-coin" style={i(k)} />
      ))}
      {[0, 1, 2, 3, 4].map((k) => (
        <Disc key={`a${k}`} x={6.8} y={4.9} z={k * 0.5} r={0.82} h={0.42} fill="var(--amber)" className="s-coin" style={i(k + 2)} />
      ))}
      <Upright x={6.8} y={4.9} z={2.42}>
        <g className="s-coin" style={i(7)}><text y="5.5" textAnchor="middle" className="l-num" fontSize="15" fill="#8a5a00">₹</text></g>
      </Upright>
    </Picture>
  );
}

/* ───────── Corners of the office ───────── */

function NoticeScene() {
  return (
    <Picture size={6}>
      <Box x={0.6} y={2} w={4.6} d={0.35} h={3.4} fill="#f8ecd4" />
      <OnLeft x={0.6} y={2.35} z={3.4}>
        <path d="M2 3l35 24L71 3" fill="none" stroke="#cdb78c" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="37" cy="27" r="9" fill="var(--alert)" />
      </OnLeft>
      <Upright x={4.6} y={4.2} z={1.2}>
        <g className="o-pop">
          <rect x="-27" y="-32" width="54" height="30" rx="10" fill="var(--b-600)" />
          <text y="-11" textAnchor="middle" className="l-num" fontSize="17" fill="white">14 d</text>
        </g>
      </Upright>
    </Picture>
  );
}

function TokenScene() {
  return (
    <Picture size={6}>
      <Box x={4.1} y={2.5} z={0.25} w={1.3} d={1.1} h={0.5} fill="#c9ccd6" soft={1.5} />
      <Box x={1} y={2.1} w={3.1} d={1.9} h={1.1} fill="var(--b-700)" soft={5} />
      <OnTop x={1} y={2.1} z={1.1}>
        <rect x="9" y="9" width="30" height="12" rx="4" fill="var(--b-400)" />
        <circle cx="42" cy="22" r="3.4" className="o-led" />
      </OnTop>
      <Upright x={2.3} y={2.8} z={2.9}>
        <g transform="translate(0 -14)">
          <circle r="20" fill="white" stroke="var(--b-100)" strokeWidth="6.5" />
          <circle r="20" fill="none" stroke="var(--alert)" strokeWidth="6.5" strokeLinecap="round" pathLength={1} className="o-ring" transform="rotate(-90)" />
          <text y="6" textAnchor="middle" className="l-num" fontSize="17" fill="var(--t-ink)">12</text>
        </g>
      </Upright>
    </Picture>
  );
}

function TeamScene() {
  return (
    <Picture size={6}>
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <g className={k === 1 ? "o-away" : undefined}>
            <Person x={0.9 + k * 1.95} y={1.5} z={0.3} shirt={["var(--b-600)", "#e39a4d", "var(--b-400)"][k]} skin={k as 0 | 1 | 2} long={k === 2} />
          </g>
          <Box x={0.2 + k * 1.95} y={2.3} w={1.6} d={1.4} h={0.9} fill="#dcb88f" />
          <Box x={0.5 + k * 1.95} y={2.55} z={0.9} w={1} d={0.12} h={0.7} fill="#2c1f38" soft={1.5} />
        </g>
      ))}
      <Upright x={2.85} y={1.5} z={1.7}>
        <g className="o-wfh">
          <path d="M-16 -14L0 -28l16 14v17h-32z" fill="var(--b-600)" stroke="var(--b-600)" strokeWidth="3" strokeLinejoin="round" />
          <rect x="-5" y="-9" width="10" height="12" rx="2.5" fill="white" />
        </g>
      </Upright>
    </Picture>
  );
}

function BoardScene() {
  return (
    <Picture size={6}>
      <Box x={0.4} y={1.9} w={5.2} d={0.35} h={4} fill="var(--paper)" />
      <OnLeft x={0.4} y={2.25} z={4}>
        {[0, 1, 2].map((c) => (
          <rect key={c} x={5 + c * 25} y="6" width="22" height="52" rx="4" fill="var(--b-100)" />
        ))}
        <rect x="8" y="10" width="16" height="12" rx="3" fill="var(--b-300)" />
        <rect x="58" y="10" width="16" height="12" rx="3" fill="var(--b-600)" />
        <rect x="58" y="25" width="16" height="12" rx="3" fill="var(--b-600)" />
        <rect x="8" y="25" width="16" height="12" rx="3" fill="var(--b-500)" className="o-card" />
      </OnLeft>
      <Person x={4.9} y={4.3} shirt="var(--b-400)" skin={1} />
    </Picture>
  );
}

function BarsScene() {
  return (
    <Picture size={6}>
      {[1.4, 2.4, 3.6].map((h, k) => (
        <g key={h}>
          <Box x={0.5 + k * 1.8} y={2.1} w={1.5} d={1.5} h={h} fill={["var(--b-300)", "var(--b-500)", "var(--alert)"][k]} className="o-bar" style={i(k)} />
          <g className="o-top" style={i(k)}>
            <Person x={1.25 + k * 1.8} y={2.85} z={h} shirt={["var(--b-600)", "#e39a4d", "var(--b-800)"][k]} skin={k as 0 | 1 | 2} long={k === 1} />
          </g>
        </g>
      ))}
    </Picture>
  );
}

function InvoiceScene() {
  return (
    <Picture size={6}>
      <Box x={0.8} y={1.9} w={3.8} d={0.3} h={4.3} fill="white" />
      <OnLeft x={0.8} y={2.2} z={4.3}>
        <rect x="6" y="7" width="24" height="7" rx="3" fill="var(--b-600)" />
        <path d="M7 23h40" stroke="var(--b-200)" strokeWidth="4" strokeLinecap="round" />
        <text x="6" y="42" className="l-num" fontSize="11.5" fill="var(--b-600)">CGST 9%</text>
        <text x="6" y="58" className="l-num" fontSize="11.5" fill="var(--b-600)">SGST 9%</text>
      </OnLeft>
      {[0, 1, 2].map((k) => (
        <Disc key={k} x={4.8} y={4.2} z={k * 0.44} r={0.7} h={0.36} fill="var(--amber)" className="o-coin" style={i(k)} />
      ))}
    </Picture>
  );
}

export const STOPS = [
  { id: "due", words: "The due date pops up", Scene: CalendarScene },
  { id: "nudge", words: "Your client gets a nudge", Scene: NudgeScene },
  { id: "papers", words: "Their papers fly in", Scene: PapersScene },
  { id: "review", words: "A second person checks", Scene: ReviewScene },
  { id: "paid", words: "Filed, billed and paid", Scene: PaidScene },
];

export const CORNERS = [
  { id: "notices", words: "Notices", Scene: NoticeScene },
  { id: "dsc", words: "DSC expiry", Scene: TokenScene },
  { id: "team", words: "Who’s in today", Scene: TeamScene },
  { id: "boards", words: "Audit boards", Scene: BoardScene },
  { id: "load", words: "Who’s overloaded", Scene: BarsScene },
  { id: "gst", words: "GST invoices", Scene: InvoiceScene },
];
