"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, Building2, CalendarDays, Files, FileText, IndianRupee, MessageCircle, Pointer, ShieldCheck, type LucideIcon } from "lucide-react";
import { APP_NAME } from "@/lib/constants";
import { Action, reducedMotion, type Cta } from "./bits";
import { CORNERS, STOPS } from "./scenes";

/** What the rolling box shows at each point along the road. */
const STEPS: LucideIcon[] = [FileText, CalendarDays, MessageCircle, Files, ShieldCheck, IndianRupee, Building2, Building2, FileText];
const LAST = STEPS.length - 1;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (t: number) => t * t * (3 - 2 * t);

/** The step each of the four turning faces carries when the box is at position p along the road. */
function facesAt(p: number) {
  return [0, 1, 2, 3].map((f) => {
    let s = f + 4 * Math.round((p - f) / 4);
    if (s > LAST) s -= 4;
    return Math.max(f, s);
  });
}

/**
 * The road. The box is held in view by CSS (position: sticky), so the browser itself keeps it steady while the
 * page scrolls, even on a phone; this only steers it left and right, rolls it, and draws the line behind it.
 * Nothing is pinned and no scrolling is taken over.
 */
function useRoad(onArrive: (arrived: boolean) => void, fill: (n: number) => void) {
  const world = useRef<HTMLDivElement>(null);
  const [reached, setReached] = useState(-1);
  const [faces, setFaces] = useState(() => facesAt(0));
  const done = useRef({ onArrive, fill });
  done.current = { onArrive, fill };

  useEffect(() => {
    const el = world.current;
    if (!el) return;
    const bed = el.querySelector<SVGPathElement>(".l-bed")!;
    const ink = el.querySelector<SVGPathElement>(".l-ink")!;
    const drawn = el.querySelector<HTMLElement>(".l-drawn")!;
    const line = drawn.querySelector<SVGSVGElement>("svg")!;
    const rail = el.querySelector<HTMLElement>(".l-rail")!;
    const cart = rail.querySelector<HTMLElement>(".l-cart")!;
    const steer = rail.querySelector<HTMLElement>(".l-steer")!;
    const hop = rail.querySelector<HTMLElement>(".l-hop")!;
    const cube = rail.querySelector<HTMLElement>(".l-cube")!;
    const calm = reducedMotion();

    let ways: { x: number; y: number }[] = [];
    let table: { x: number; y: number }[] = [];
    let height = 0;
    let frame = 0;
    let lastFaces = "";
    let lastReached = -2;
    let lastStep = 0;
    let arrived = false;

    const measure = () => {
      const box = el.getBoundingClientRect();
      ways = [...el.querySelectorAll<HTMLElement>("[data-way]")].map((n) => {
        const r = n.getBoundingClientRect();
        return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
      });
      if (ways.length < 2) return;
      let d = `M${ways[0].x.toFixed(1)} ${ways[0].y.toFixed(1)}`;
      for (let k = 1; k < ways.length; k++) {
        const a = ways[k - 1];
        const b = ways[k];
        const bend = (b.y - a.y) * 0.55;
        d += `C${a.x.toFixed(1)} ${(a.y + bend).toFixed(1)} ${b.x.toFixed(1)} ${(b.y - bend).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      }
      height = box.height;
      bed.setAttribute("d", d);
      ink.setAttribute("d", d);
      rail.style.height = `${ways[ways.length - 1].y}px`;
      const total = ink.getTotalLength();
      const count = Math.max(60, Math.round(total / 9));
      table = Array.from({ length: count + 1 }, (_, k) => {
        const p = ink.getPointAtLength((total * k) / count);
        return { x: p.x, y: p.y };
      });
    };

    /** Where the road is at height y: sideways position and steepness. */
    const lookup = (y: number) => {
      let lo = 0;
      let hi = table.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (table[mid].y <= y) lo = mid;
        else hi = mid;
      }
      const a = table[lo];
      const b = table[hi];
      const t = clamp((y - a.y) / Math.max(0.01, b.y - a.y));
      return { x: a.x + (b.x - a.x) * t, lean: clamp(((b.x - a.x) / Math.max(1, b.y - a.y)) * 7, -13, 13) };
    };

    const paint = () => {
      frame = 0;
      if (table.length === 0) return;
      const end = ways[LAST].y;
      const y = calm ? end : clamp(cart.getBoundingClientRect().top - el.getBoundingClientRect().top, 0, end);
      const here = lookup(y);
      let k = 0;
      while (k < LAST - 1 && ways[k + 1].y <= y) k++;
      const p = k + ease(clamp((y - ways[k].y) / Math.max(1, ways[k + 1].y - ways[k].y)));

      const hidden = (height - y).toFixed(1);
      drawn.style.transform = `translate3d(0,${-hidden}px,0)`;
      line.style.transform = `translate3d(0,${hidden}px,0)`;
      steer.style.transform = `translate3d(${here.x.toFixed(1)}px,0,0)`;
      cube.style.transform = `rotateZ(${here.lean.toFixed(1)}deg) rotateX(-17deg) rotateY(-26deg) rotateX(${(-90 * p).toFixed(1)}deg)`;

      const next = facesAt(p);
      if (next.join() !== lastFaces) {
        lastFaces = next.join();
        setFaces(next);
      }
      // A stop wakes up as the box rolls onto it, and stays awake until the box is well past it again.
      let now = -1;
      for (let s = 0; s < STOPS.length; s++) if (y >= ways[s + 1].y - (s <= lastReached ? 230 : 84)) now = s;
      if (now !== lastReached) {
        if (now > lastReached && !calm) hop.animate([{ transform: "none" }, { transform: "scale(1.2,.74)" }, { transform: "scale(.9,1.16)" }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.22,1,.36,1)" });
        lastReached = now;
        setReached(now);
      }
      const step = Math.round(p);
      if (step !== lastStep) {
        lastStep = step;
        if (step >= 5) done.current.fill(2);
        if (step >= 7) done.current.fill(3);
      }
      const home = y >= end - 3;
      if (home !== arrived) {
        arrived = home;
        done.current.onArrive(home);
      }
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const rebuild = () => {
      measure();
      ask();
    };

    rebuild();
    const size = new ResizeObserver(rebuild);
    size.observe(el);
    document.fonts?.ready.then(rebuild);
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      size.disconnect();
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      cancelAnimationFrame(frame);
    };
  }, []);

  return { world, reached, faces };
}

/** Office corners play only while they are on screen. */
function useOnScreen() {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle("is-on", e.isIntersecting)), { rootMargin: "-18% 0px -14% 0px" });
    [...el.children].forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, []);
  return list;
}

/** Windows of the office tower: grid column and row. The sign and the door take the gaps. */
const WINDOWS = Array.from({ length: 7 * 6 }, (_, k) => ({ col: (k % 6) + 1, row: Math.floor(k / 6) + 1 })).filter(
  ({ col, row }) => !(row >= 2 && row <= 5 && col >= 2 && col <= 5) && !(row === 7 && (col === 3 || col === 4)),
);

function Walker({ shirt, skin, i }: { shirt: string; skin: string; i: number }) {
  return (
    <svg viewBox="-14 -46 28 54" className="l-walker" style={{ "--i": i } as CSSProperties} aria-hidden="true">
      <path d="M-10.5 -1V-16a10.5 10.5 0 0 1 21 0V-1a10.5 5.2 0 0 1-21 0z" fill={shirt} />
      <circle cy="-33" r="9" fill={skin} />
      <path d="M-9.4 -33c-1-13 19.8-13.5 18.8-.2-1.5-3.2-4.8-5.3-9.4-5.6-4.6.3-8 2.5-9.4 5.8z" fill="#1b1026" />
    </svg>
  );
}

export function World({ app, lead, ticked, onTick, fill }: { app: Cta; lead: Cta; ticked: boolean; onTick: () => void; fill: (n: number) => void }) {
  const [arrived, setArrived] = useState(false);
  const { world, reached, faces } = useRoad(setArrived, fill);
  const corners = useOnScreen();

  const tick = () => {
    if (ticked) return;
    navigator.vibrate?.(18);
    fill(3);
    onTick();
  };

  return (
    <main className={`l-world ${arrived || ticked ? "is-home" : ""} ${ticked ? "is-done" : ""}`} ref={world}>
      <svg className="l-path" aria-hidden="true"><path className="l-bed" /></svg>
      <div className="l-drawn" aria-hidden="true">
        <svg className="l-path"><path className="l-ink" /></svg>
      </div>
      <div className="l-rail" aria-hidden="true">
        <div className="l-cart">
          <div className="l-steer">
            <span className="l-cubeshadow" />
            <div className="l-hop">
              <div className="l-cube">
                {faces.map((s, f) => {
                  const Icon = STEPS[s];
                  return <span key={f} className={`l-face f${f}`}><Icon strokeWidth={2.4} /></span>;
                })}
                <span className="l-face fl" />
                <span className="l-face fr" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="l-journey">
        <span data-way className="l-start" />
        <h2>Follow one filing</h2>
        <ol className="l-stops">
          {STOPS.map(({ id, words, Scene }, k) => (
            <li key={id} className={`l-stop ${reached >= k ? "is-on" : ""}`}>
              <div className="l-isle">
                <div className="l-dip"><Scene /></div>
                <span data-way className="l-spot" />
              </div>
              <p>{words}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="l-street">
        <h2 className="l-split"><span>The rest of</span> <span>your office</span></h2>
        <span data-way className="l-street-in" />
        <ul ref={corners}>
          {CORNERS.map(({ id, words, Scene }) => (
            <li key={id}>
              <Scene />
              <p>{words}</p>
            </li>
          ))}
        </ul>
        <span data-way className="l-street-out" />
      </section>

      <section className="l-final">
        <h2 className="l-split">
          {ticked ? <><span>No box</span> <span>left.</span></> : <><span>One box</span> <span>left.</span></>}
        </h2>
        <div className="l-tower">
          {WINDOWS.map(({ col, row }, k) => (
            <i key={k} style={{ gridColumn: col, gridRow: row, "--i": (k * 7) % 11 } as CSSProperties} />
          ))}
          <button type="button" className="l-sign" onClick={tick} disabled={ticked} aria-label={ticked ? "The last box is ticked" : "Tick the last box"}>
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <rect width="32" height="32" rx="9" fill="var(--b-600)" />
              <rect x="6" y="6" width="9" height="9" rx="2.8" fill="white" />
              <rect x="17" y="6" width="9" height="9" rx="2.8" fill="white" opacity=".58" />
              <rect x="6" y="17" width="9" height="9" rx="2.8" fill="white" opacity=".32" />
              <rect x="17.5" y="17.5" width="8" height="8" rx="2.5" className="l-slot" />
              <rect x="17" y="17" width="9" height="9" rx="2.8" className="l-landed" />
              <path d="M17 21.6l3.7 3.7 6.4-8.6" pathLength={1} className="l-tickmark" />
            </svg>
            <span data-way className="l-slotpoint" />
            <span className="l-tap"><Pointer size={22} strokeWidth={2.4} fill="white" /></span>
            <span className="l-here"><b /></span>
            <span className="l-confetti">
              {Array.from({ length: 18 }, (_, k) => <i key={k} style={{ "--a": `${k * 20}deg`, "--i": k % 5 } as CSSProperties} />)}
            </span>
          </button>
          <span className="l-door" />
          <span className="l-leave">
            <Walker shirt="var(--b-400)" skin="#e0a983" i={0} />
            <Walker shirt="#e39a4d" skin="#a86d4b" i={1} />
            <Walker shirt="var(--b-200)" skin="#c58a63" i={2} />
          </span>
        </div>
        <div className="l-ground">
          <p className="l-hint" key={String(ticked)} aria-live="polite">{ticked ? "All done. Go home." : "Tick the empty box."}</p>
          <div className="l-cta" data-cta>
            <Action to={lead} className="l-btn l-btn-light"><ArrowRight size={17} strokeWidth={2.6} /></Action>
            <Action to={app} className="l-btn l-btn-ghost" />
          </div>
          <footer>
            <nav aria-label="More">
              <Link href="/guide">User guide</Link>
              <Link href="/login">Firm log in</Link>
              <Link href="/portal/login">Client portal</Link>
            </nav>
            <p>© {new Date().getFullYear()} {APP_NAME}</p>
          </footer>
        </div>
      </section>
    </main>
  );
}
