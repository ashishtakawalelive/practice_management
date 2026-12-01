import { APP_NAME, APP_TAGLINE } from "@/lib/constants";

/**
 * "Last box ticked": a corner of the filing status grid, its cells filling up until the last one is ticked.
 * Follows the colour theme. The browser-tab copies (app/icon.svg, favicon.ico, apple-icon.png) use the plum theme.
 */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-brand-600" />
      <rect x="6" y="6" width="9" height="9" rx="2.8" fill="white" />
      <rect x="17" y="6" width="9" height="9" rx="2.8" fill="white" opacity=".58" />
      <rect x="6" y="17" width="9" height="9" rx="2.8" fill="white" opacity=".32" />
      <path d="M17 21.6l3.7 3.7 6.4-8.6" fill="none" stroke="white" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark size={32} />
      <div className="leading-tight">
        <div className={onDark ? "font-display text-[16px] font-bold tracking-tight text-white" : "font-display text-[16px] font-bold tracking-tight text-ink"}>{APP_NAME}</div>
        <div className={onDark ? "text-[12px] font-semibold uppercase tracking-wider text-acid-400" : "text-[12px] font-semibold uppercase tracking-wider text-muted"}>
          {APP_TAGLINE}
        </div>
      </div>
    </div>
  );
}
