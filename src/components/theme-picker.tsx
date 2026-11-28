"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Check, Palette } from "lucide-react";
import { THEMES, type ThemeId } from "@/lib/themes";
import { setTheme } from "@/app/theme-actions";

/** Palette button with the colour themes; switches instantly, then saves the choice in a cookie. */
export function ThemePicker({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<string>("");
  const [, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => setCurrent(document.documentElement.dataset.theme ?? ""), []);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  function choose(id: ThemeId) {
    document.documentElement.dataset.theme = id;
    setCurrent(id);
    start(() => setTheme(id));
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        title="Colour theme"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="squash rounded-full p-2 text-slate-700 hover:bg-slate-100 hover:text-ink"
      >
        <Palette className="h-[18px] w-[18px]" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-56 rounded-xl border border-line bg-white p-1.5 shadow-raised">
          <p className="px-2.5 pt-1.5 pb-1 text-xs font-bold tracking-wider text-muted uppercase">Colour theme</p>
          {(Object.entries(THEMES) as [ThemeId, (typeof THEMES)[ThemeId]][]).map(([id, t]) => (
            <button
              key={id}
              role="menuitemradio"
              aria-checked={current === id}
              onClick={() => choose(id)}
              className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm font-semibold text-ink hover:bg-slate-100"
            >
              <span className="flex -space-x-1">
                {t.swatch.map((c) => (
                  <span key={c} className="h-4 w-4 rounded-full ring-2 ring-white" style={{ background: c }} />
                ))}
              </span>
              <span className="flex-1">{t.label}</span>
              {current === id && <Check className="h-4 w-4 text-brand-600" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
