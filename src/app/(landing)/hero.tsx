"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, Check, Moon, Phone, Sun } from "lucide-react";
import { APP_NAME } from "@/lib/constants";
import { Action, reducedMotion, type Cta } from "./bits";

const COLS = ["TDS", "GSTR-1", "GSTR-3B"];
const ROWS = ["Patil Engg.", "Bluewave", "GreenLeaf", "Mehta Tex."];

/*
 * Twelve things lying on a CA's desk on the night of the 20th. Each one is the back of a cell on the filing
 * board: x / y say where it lies at night (percent of the desk's width / rows from the top), r how it is turned.
 */
const MESS: { x: number; y: number; r: number; z: number; face: ReactNode }[] = [
  { x: 20, y: 0.15, r: -8, z: 5, face: <span className="m-chat"><b>Sir, GST filed?</b><i>11:52 PM</i><em>12</em></span> },
  { x: 53, y: -0.5, r: 7, z: 3, face: <span className="m-note">TDS<br />7th !!</span> },
  { x: 84, y: 0.35, r: -5, z: 2, face: <span className="m-excel"><b>final_v7.xlsx</b></span> },
  { x: 34, y: 1.5, r: 11, z: 2, face: <span className="m-paper"><b>Bank stmt</b></span> },
  { x: 70, y: 1.2, r: -12, z: 6, face: <span className="m-call"><Phone size="1em" strokeWidth={3} /> 3 missed calls</span> },
  { x: 93, y: 1.9, r: 14, z: 4, face: <span className="m-letter"><b>NOTICE</b></span> },
  { x: 9, y: 1.95, r: -14, z: 4, face: <span className="m-day"><b>20</b></span> },
  { x: 55, y: 2.45, r: -6, z: 4, face: <span className="m-bill"><b>₹ ?</b><i>UNPAID</i></span> },
  { x: 79, y: 2.95, r: 6, z: 6, face: <span className="m-reply"><b>Form 16 pls 🙏</b><i>✓✓</i></span> },
  { x: 27, y: 3.35, r: 8, z: 3, face: <span className="m-folder"><b>Patil</b></span> },
  { x: 54, y: 3.75, r: -18, z: 5, face: <span className="m-token"><b>DSC</b><i>expired</i></span> },
  { x: 92, y: 3.8, r: 0, z: 3, face: <span className="m-cup" /> },
];

/** Centre of each column, in percent of the desk's width. Mirrors the grid in landing.css. */
const COL_X = [40.3, 63, 85.7];

function Board({ day }: { day: boolean }) {
  // The pending count runs down as the cells turn over.
  const [left, setLeft] = useState(MESS.length);
  useEffect(() => {
    if (reducedMotion()) {
      setLeft(day ? 0 : MESS.length);
      return;
    }
    if (!day) {
      setLeft(MESS.length);
      return;
    }
    const timers = MESS.map((_, k) => window.setTimeout(() => setLeft(MESS.length - 1 - k), 620 + k * 62));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [day]);

  // Two sheets tilt together: the surface, and the things above it. Kept apart so a thing turning over in
  // mid-air never cuts into the surface.
  return (
    <div className="l-desk">
      <div className="l-tilt l-surface">
        <span className="l-wood" />
        <span className="l-glass" />
        <div className="l-desk-head">
          <b>Filing status</b>
          <span className={left === 0 ? "is-done" : ""}>{left === 0 ? <><Check size="1em" strokeWidth={4} /> All filed</> : `${left} pending`}</span>
        </div>
        <div className="l-grid">
          <span />
          {COLS.map((c) => <small key={c}>{c}</small>)}
          {ROWS.map((name) => <small key={name} className="l-name">{name}</small>)}
        </div>
      </div>
      <div className="l-tilt l-things">
        <div className="l-grid">
          {MESS.map((m, k) => {
            const row = Math.floor(k / 3);
            const col = k % 3;
            const style = { gridRow: row + 2, gridColumn: col + 2, "--i": k, "--x": m.x - COL_X[col], "--y": m.y - row - 0.5, "--r": `${m.r}deg`, "--z": m.z } as CSSProperties;
            return (
              <span key={k} className="l-cell" style={style}>
                <span className="l-px">
                  <span className="l-py">
                    <span className="l-bob">
                      <span className="l-flip">
                        <span className="l-front">{m.face}</span>
                        <span className="l-back"><Check size="1em" strokeWidth={4} /></span>
                      </span>
                    </span>
                  </span>
                </span>
              </span>
            );
          })}
        </div>
      </div>
      <span className="l-sparks">
        {Array.from({ length: 10 }, (_, k) => <i key={k} style={{ "--a": `${k * 36}deg`, "--i": k } as CSSProperties} />)}
      </span>
    </div>
  );
}

export function Hero({ day, setDay, lead }: { day: boolean; setDay: (day: boolean) => void; lead: Cta }) {
  return (
    <section className="l-hero" id="top">
      <div className="l-daylight" aria-hidden="true" />
      <div className="l-hero-in">
        <div className="l-head">
          <h1>
            <span>Home by six.</span> <span>Even on the 20th.</span>
          </h1>
          <p>One board for every due date, document, review and invoice. Built for CA firms.</p>
        </div>

        <div className="l-show">
          <div className="l-stage" onClick={() => setDay(!day)} aria-hidden="true">
            <span className="l-lamp"><i /><b /></span>
            <Board day={day} />
          </div>
          <div className="l-switch" role="group" aria-label="Compare a filing day">
            <span className="l-thumb" />
            <button type="button" aria-pressed={!day} onClick={() => setDay(false)}>
              <Moon size={17} strokeWidth={2.6} />
              <span><b>11:58 PM</b><small>without</small></span>
            </button>
            <button type="button" aria-pressed={day} onClick={() => setDay(true)}>
              <Sun size={17} strokeWidth={2.6} />
              <span><b>6:00 PM</b><small>with {APP_NAME}</small></span>
            </button>
          </div>
        </div>

        <div className="l-cta" data-cta>
          <Action to={lead} className="l-btn l-btn-lead"><ArrowRight size={17} strokeWidth={2.6} /></Action>
        </div>
      </div>
    </section>
  );
}
