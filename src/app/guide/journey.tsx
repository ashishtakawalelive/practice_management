"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, ChevronDown, Search } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { ThemePicker } from "@/components/theme-picker";
import { APP_NAME } from "@/lib/constants";
import { CHAPTERS, CLIENT_CHAPTERS, CLIENT_STUCK, MONTH_STOPS, ROUTINE, STUCK, VIEW_NAME, type Chapter, type View } from "./content";
import { Scene } from "./scenes";

const vars = (v: Record<string, string | number>) => v as CSSProperties;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function go(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
}

/** "Press **Save**" → the quoted screen names rendered as keys. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("**").map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>))}
    </>
  );
}

/**
 * Scroll engine. Writes progress straight to the DOM (no React re-render per frame):
 *  [data-road]  draws its path and moves its traveller along it
 *  the root     gets --page, the progress through the whole guide
 */
function useScrollEngine(root: React.RefObject<HTMLDivElement | null>, view: View) {
  useEffect(() => {
    const el = root.current;
    if (!el || reducedMotion()) return;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const vh = window.innerHeight;
      const max = document.documentElement.scrollHeight - vh;
      el.style.setProperty("--page", String(max > 0 ? clamp(window.scrollY / max) : 0));
      el.querySelectorAll<SVGSVGElement>("[data-road]").forEach((svg) => {
        const r = svg.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const p = clamp((vh * 0.85 - r.top) / (vh * 0.55 + r.height * 0.4));
        const path = svg.querySelector<SVGPathElement>(".g-road-ink");
        const traveller = svg.querySelector<SVGGElement>(".g-traveller");
        if (!path || !traveller) return;
        path.style.strokeDashoffset = String(1 - p);
        const at = path.getPointAtLength(path.getTotalLength() * p);
        traveller.setAttribute("transform", `translate(${at.x} ${at.y})`);
      });
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      cancelAnimationFrame(frame);
    };
  }, [root, view]);
}

/** Which step sits at the reading line, per chapter; and which chapter that is. */
function useReadingLine(view: View) {
  const [steps, setSteps] = useState<Record<string, number>>({});
  const [chapter, setChapter] = useState(-1);
  useEffect(() => {
    setSteps({});
    setChapter(-1);
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const { chapter: id, step } = (e.target as HTMLElement).dataset;
          if (!id) continue;
          setSteps((s) => (s[id] === Number(step) ? s : { ...s, [id]: Number(step) }));
        }
      },
      // On phones the mini screen covers the upper part, so the reading line sits lower.
      { rootMargin: window.matchMedia("(max-width: 900px)").matches ? "-72% 0px -27% 0px" : "-55% 0px -44% 0px" },
    );
    const at = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const i = Number((e.target as HTMLElement).dataset.index);
          if (e.isIntersecting) setChapter(i);
          else if (i === 0 && e.boundingClientRect.top > 0) setChapter(-1);
        }
      },
      { rootMargin: "-50% 0px -49% 0px" },
    );
    document.querySelectorAll("[data-step]").forEach((n) => seen.observe(n));
    document.querySelectorAll("[data-index]").forEach((n) => at.observe(n));
    return () => {
      seen.disconnect();
      at.disconnect();
    };
  }, [view]);
  return { steps, chapter };
}

function Finder() {
  const [q, setQ] = useState("");
  const all = useMemo(() => CHAPTERS.flatMap((c) => c.steps.map((s, i) => ({ id: `${c.id}-${i}`, chapter: c.nav, title: s.title, text: `${s.title} ${s.how} ${c.title} ${c.nav}`.toLowerCase() }))), []);
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hits = words.length ? all.filter((s) => words.every((w) => s.text.includes(w))).slice(0, 6) : [];
  return (
    <div className="g-finder">
      <label>
        <Search size={17} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="How do I… try “invoice”, “leave”, “reminder”" aria-label="Search the guide" />
      </label>
      {words.length > 0 && (
        <ul>
          {hits.length === 0 && <li className="g-empty">No step matches. Try one word, such as “GST”.</li>}
          {hits.map((h) => (
            <li key={h.id}>
              <button type="button" onClick={() => { setQ(""); go(h.id); }}>
                <span>{h.title}</span>
                <small>{h.chapter}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Hero artwork: a month's filing grid that fills in once when the page opens. */
function HeroGrid() {
  return (
    <div className="g-herogrid" aria-hidden="true">
      {Array.from({ length: 48 }, (_, i) => (
        // Fill order sweeps diagonally across the grid.
        <span key={i} style={vars({ "--n": (i % 8) + Math.floor(i / 8) * 1.4 })}>
          <i><Check size={14} strokeWidth={3.5} /></i>
        </span>
      ))}
    </div>
  );
}

/**
 * Due dates the reader swipes, drags or arrows through sideways. The cards lift and straighten as they come
 * into view; only the sideways position drives this, so scrolling down the page passes straight through.
 */
function MonthRhythm() {
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number } | null>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const sync = () => {
    const el = scroller.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    el.style.setProperty("--p", String(max > 0 ? clamp(el.scrollLeft / max) : 0));
    const next = { start: el.scrollLeft <= 2, end: el.scrollLeft >= max - 2 };
    setEdge((e) => (e.start === next.start && e.end === next.end ? e : next));
  };
  useEffect(() => {
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  const move = (direction: 1 | -1) => {
    const el = scroller.current;
    const card = el?.querySelector("article");
    if (el && card) el.scrollBy({ left: direction * (card.offsetWidth + 28), behavior: reducedMotion() ? "auto" : "smooth" });
  };
  const release = () => {
    drag.current = null;
    scroller.current?.classList.remove("is-dragging");
  };

  return (
    <section className="g-month">
      <div className="g-month-head">
        <div>
          <h2>Every month has a rhythm</h2>
          <p>These are the starting due dates. A manager can change any of them under Compliance setup.</p>
        </div>
        <div className="g-arrows">
          <span>Swipe or drag sideways</span>
          <button type="button" className="squash" aria-label="Earlier dates" disabled={edge.start} onClick={() => move(-1)}><ArrowLeft size={19} /></button>
          <button type="button" className="squash" aria-label="Later dates" disabled={edge.end} onClick={() => move(1)}><ArrowRight size={19} /></button>
        </div>
      </div>
      <div
        className="g-scroller"
        ref={scroller}
        tabIndex={0}
        role="region"
        aria-label="Monthly due dates, scrolls sideways"
        onScroll={sync}
        // Touch screens and trackpads scroll natively; this adds click-and-drag for a mouse.
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || e.button !== 0) return;
          drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft };
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.classList.add("is-dragging");
        }}
        onPointerMove={(e) => {
          if (drag.current) e.currentTarget.scrollLeft = drag.current.left - (e.clientX - drag.current.x);
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <div className="g-track">
          {MONTH_STOPS.map((s, i) => (
            <article key={s.name} style={vars({ "--at": i / (MONTH_STOPS.length - 1) })}>
              <b>{s.day}</b>
              <h3>{s.name}</h3>
              <p>{s.note}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The winding road between two chapters, with the filing slip travelling along it. */
function Road({ flip }: { flip: boolean }) {
  const d = flip ? "M470 0 C470 90 130 70 130 160" : "M130 0 C130 90 470 70 470 160";
  return (
    <div className="g-road">
      <svg viewBox="0 0 600 160" data-road fill="none" aria-hidden="true">
        <path d={d} className="g-road-bed" />
        <path d={d} pathLength={1} className="g-road-ink" />
        <g className="g-traveller" transform={flip ? "translate(130 160)" : "translate(470 160)"}>
          <circle r="17" />
          <path d="M-6 -8h8l4 4v12h-12z M-3 0h6 M-3 4h6" />
        </g>
      </svg>
    </div>
  );
}

function Slip({ chapter }: { chapter: number }) {
  const c = CHAPTERS[chapter];
  return (
    <aside className={`g-slip ${c ? "is-on" : ""}`} aria-hidden="true">
      <small>Following one filing</small>
      <b>Patil Engineering</b>
      <span>GSTR-3B · Nov 2026</span>
      <em key={chapter}>{c?.stamp}</em>
      <div>
        {CHAPTERS.map((x, i) => <i key={x.id} className={i <= chapter ? "is-on" : ""} />)}
      </div>
    </aside>
  );
}

export function Journey({ signedIn }: { signedIn: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLElement>(null);
  const [view, setView] = useState<View>("firm");
  useScrollEngine(root, view);
  const { steps, chapter } = useReadingLine(view);
  const client = view === "client";
  const chapters: Chapter[] = client ? CLIENT_CHAPTERS : CHAPTERS;
  const app = client
    ? { href: "/portal/login", label: "Client sign in" }
    : signedIn
      ? { href: "/dashboard", label: "Back to the app" }
      : { href: "/login", label: "Sign in" };

  // Both buttons behave the same way: show that journey from its beginning.
  const choose = (next: View) => {
    setView(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  // Keep the current stop visible in the chapter strip on narrow screens.
  useEffect(() => {
    const strip = rail.current;
    const dot = strip?.querySelector<HTMLElement>('[aria-current="step"]');
    if (strip && dot) strip.scrollTo({ left: dot.offsetLeft - strip.clientWidth / 2 + dot.clientWidth / 2, behavior: reducedMotion() ? "auto" : "smooth" });
  }, [chapter]);

  return (
    <div className={`guide ${client ? "is-client" : ""}`} ref={root}>
      <header className="g-top">
        <div className="g-top-row">
          <a href="#start" className="g-brand">
            <LogoMark size={30} />
            <span>{APP_NAME}<small>User guide</small></span>
          </a>
          <div className="g-roles" role="group" aria-label="Show the guide for">
            {(["firm", "client"] as const).map((v) => (
              <button key={v} type="button" className="squash" aria-pressed={view === v} onClick={() => choose(v)}>
                {VIEW_NAME[v]}
              </button>
            ))}
          </div>
          <ThemePicker />
          <Link href={app.href} className="g-cta squash">{app.label} <ArrowRight size={15} /></Link>
        </div>
        {!client && (
          <nav className="g-rail" ref={rail} aria-label="Chapters">
            {CHAPTERS.map((c, i) => (
              <button key={c.id} type="button" onClick={() => go(c.id)} aria-current={chapter === i ? "step" : undefined} className={i < chapter ? "is-past" : ""}>
                <i>{i < chapter ? <Check size={10} strokeWidth={4} /> : i + 1}</i>
                {c.nav}
              </button>
            ))}
          </nav>
        )}
        <div className="g-progress" />
      </header>

      <section className="g-hero" id="start">
        <div className="g-hero-inner">
          <div className="g-hero-copy">
            {client ? (
              <>
                <h1>Send your documents and <span>track every filing.</span></h1>
                <p>A short guide to your client portal. Each step says what to press and what you should see when it worked.</p>
              </>
            ) : (
              <>
                <h1>Follow one filing from first sign-in to <span>money received.</span></h1>
                <p>A step-by-step journey through {APP_NAME}. Each step says what to press and what you should see when it worked.</p>
                <Finder />
              </>
            )}
            <div className="g-hero-actions">
              <button type="button" className="g-cta squash" onClick={() => go(chapters[0].id)}>Start the journey <ArrowDown size={15} /></button>
              <span>{client ? "3 steps · for clients of the firm" : "12 stops · for managers and staff"}</span>
            </div>
          </div>
          <div className="g-hero-art">
            <HeroGrid />
            <p>{client ? "Your filings, completed one by one." : "One month of filings, cleared one by one."}</p>
          </div>
        </div>
      </section>

      {!client && <MonthRhythm />}

      {chapters.map((c, ci) => {
        const step = Math.min(steps[c.id] ?? 0, c.steps.length - 1);
        return (
          <Fragment key={c.id}>
            <Road flip={ci % 2 === 1} />
            <section className={`g-chapter ${ci % 2 ? "is-flipped" : ""}`} id={c.id} data-index={ci}>
              <div className="g-chapter-head">
                <i>{ci + 1}</i>
                <h2>{c.title}</h2>
                <p>{c.intro}</p>
              </div>
              <div className="g-stage">
                <div className="g-sticky">
                  <Scene id={c.id} step={step} />
                  <div className="g-dots">
                    {c.steps.map((s, i) => (
                      <button key={s.title} type="button" aria-label={`Show step ${i + 1}: ${s.title}`} className={i === step ? "is-on" : ""} onClick={() => go(`${c.id}-${i}`)} />
                    ))}
                  </div>
                </div>
                <ol className="g-steps">
                  {c.steps.map((s, i) => (
                    <li key={s.title} id={`${c.id}-${i}`} data-chapter={c.id} data-step={i} className={i === step ? "is-on" : ""}>
                      <div>
                        {!client && <span className="g-who">{s.who.length === 1 ? "Manager only" : "Manager and staff"}</span>}
                        <h3>{s.title}</h3>
                        <p><Rich text={s.how} /></p>
                        <p className="g-result"><Check size={15} strokeWidth={3} /><span><b>You should see</b> <Rich text={s.result} /></span></p>
                      </div>
                    </li>
                  ))}
                  <li className="g-open">
                    <Link href={c.href} className="g-cta squash">
                      {c.open} <ArrowRight size={15} />
                    </Link>
                  </li>
                </ol>
              </div>
            </section>
          </Fragment>
        );
      })}

      <Road flip={false} />

      <section className="g-finish">
        {client ? (
          <>
            <h2>That is all you need</h2>
            <p>Upload what is asked for, and check back for progress.</p>
          </>
        ) : (
          <>
            <h2>You have walked the whole route</h2>
            <p>Keep this rhythm and nothing slips.</p>
            <div className="g-routine focus-group">
              {ROUTINE.map((r) => (
                <article key={r.when}>
                  <small>{r.who}</small>
                  <h3>{r.when}</h3>
                  <ul>{r.items.map((t) => <li key={t}><Check size={14} strokeWidth={3} />{t}</li>)}</ul>
                </article>
              ))}
            </div>
          </>
        )}

        <h2 id="stuck">Stuck? Find the message you saw</h2>
        <div className="g-stuck">
          {(client ? CLIENT_STUCK : STUCK).map((s) => (
            <details key={s.says}>
              <summary>{s.says}<ChevronDown size={17} /></summary>
              <p>{s.fix}</p>
            </details>
          ))}
        </div>

        <div className="g-end">
          <Link href={app.href} className="g-cta squash">{app.label} <ArrowRight size={15} /></Link>
          <button type="button" className="g-ghost squash" onClick={() => go("start")}>Back to the start <ArrowUp size={15} /></button>
        </div>
      </section>

      {!client && <Slip chapter={chapter} />}
    </div>
  );
}
