"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { APP_NAME } from "@/lib/constants";
import { Action, reducedMotion, type Cta } from "./bits";
import { Hero } from "./hero";
import { World } from "./world";

/** The logo as a progress mark: one box fills per section, and the visitor ticks the last one. */
function ProgressMark({ filled, ticked }: { filled: number; ticked: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className="l-mark" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--b-600)" />
      <rect x="6" y="6" width="9" height="9" rx="2.8" fill="white" className={filled > 0 ? "is-on" : ""} />
      <rect x="17" y="6" width="9" height="9" rx="2.8" fill="white" className={filled > 1 ? "is-on" : ""} />
      <rect x="6" y="17" width="9" height="9" rx="2.8" fill="white" className={filled > 2 ? "is-on" : ""} />
      <path d="M17 21.6l3.7 3.7 6.4-8.6" pathLength={1} className={ticked ? "is-on" : ""} />
    </svg>
  );
}

export function Landing({ app, lead }: { app: Cta; lead: Cta }) {
  const root = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [day, setDayState] = useState(false);
  const [filled, setFilled] = useState(0);
  const [ticked, setTicked] = useState(false);
  const [inHero, setInHero] = useState(true);
  const [floating, setFloating] = useState(false);
  const chosen = useRef(false);

  const setDay = useCallback((next: boolean) => {
    chosen.current = true;
    setDayState(next);
  }, []);
  const fill = useCallback((n: number) => setFilled((f) => Math.max(f, n)), []);

  // Night first, then the light comes on by itself. Anyone who prefers less motion gets daylight at once.
  useEffect(() => {
    if (reducedMotion()) {
      setDayState(true);
      return;
    }
    setLive(true);
    let timer = 0;
    const start = () => {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", start);
      timer = window.setTimeout(() => !chosen.current && setDayState(true), 2300);
    };
    document.addEventListener("visibilitychange", start);
    start();
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", start);
    };
  }, []);

  useEffect(() => {
    if (day) fill(1);
  }, [day, fill]);

  // The phone's own browser bar follows the sky.
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const el = root.current;
    if (!meta || !el) return;
    const sky = getComputedStyle(el);
    meta.content = (inHero && !day ? sky.getPropertyValue("--night") : sky.getPropertyValue("--t-canvas")).trim() || meta.content;
  }, [day, inHero]);

  // Where are we? Decides the bar's colours and when the floating button shows on phones.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const hero = el.querySelector(".l-hero");
    const buttons = [...el.querySelectorAll("[data-cta]")];
    const seen = new Set<Element>();
    const a = new IntersectionObserver(([e]) => setInHero(e.isIntersecting), { rootMargin: "0px 0px -92% 0px" });
    const b = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) seen.add(e.target);
        else seen.delete(e.target);
      }
      setFloating(seen.size === 0);
    });
    if (hero) a.observe(hero);
    buttons.forEach((n) => b.observe(n));
    return () => {
      a.disconnect();
      b.disconnect();
    };
  }, []);

  return (
    <div ref={root} className={`landing ${live ? "l-live" : ""} ${day ? "is-day" : "is-night"} ${inHero && !day ? "bar-night" : ""}`}>
      <header className="l-bar">
        <div>
          <a href="#top" className="l-brand">
            <ProgressMark filled={filled} ticked={ticked} />
            <span>{APP_NAME.split(" ").map((word) => <span key={word}>{word} </span>)}</span>
          </a>
          <Link href="/guide" className="l-textlink">How it works</Link>
          <Action to={app} className="l-btn l-btn-bar" />
        </div>
      </header>

      <Hero day={day} setDay={setDay} lead={lead} />
      <World app={app} lead={lead} ticked={ticked} onTick={() => setTicked(true)} fill={fill} />

      {/* Phones only, and only when there is something to ask for: a demo or a new workspace. */}
      {lead.href !== "/guide" && (
        <div className={`l-float ${floating ? "is-on" : ""}`}>
          <Action to={lead} className="l-btn l-btn-lead" />
        </div>
      )}
    </div>
  );
}
