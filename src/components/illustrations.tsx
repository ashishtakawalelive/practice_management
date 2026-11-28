/*
 * Small spot illustrations for empty states. Drawn with theme variables, so they follow the colour theme.
 * --b-* is the theme colour, --n-* its neutrals.
 */
export type ArtName = "inbox" | "done" | "search" | "docs" | "calendar" | "team";

const F = { fill: "var(--b-50)", stroke: "var(--b-300)" };

export function SpotArt({ name, size = 120 }: { name: ArtName; size?: number }) {
  return (
    <svg width={size} height={size * 0.75} viewBox="0 0 160 120" aria-hidden="true" className="overflow-visible">
      <ellipse cx="80" cy="108" rx="54" ry="6" fill="var(--n-100)" />
      {ART[name]}
      {/* sparkles */}
      <path d="M134 22l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="var(--b-300)" className="art-twinkle" />
      <circle cx="22" cy="34" r="3" fill="var(--b-200)" className="art-twinkle [animation-delay:600ms]" />
      <circle cx="142" cy="74" r="2.5" fill="var(--n-300)" />
    </svg>
  );
}

const ART: Record<ArtName, React.ReactNode> = {
  inbox: (
    <g className="art-float">
      <rect x="52" y="20" width="56" height="44" rx="6" fill="white" stroke="var(--n-300)" strokeWidth="2" transform="rotate(-6 80 42)" />
      <rect x="56" y="28" width="52" height="40" rx="6" fill="white" stroke="var(--b-300)" strokeWidth="2" />
      <path d="M64 40h32M64 48h24M64 56h28" stroke="var(--n-300)" strokeWidth="3" strokeLinecap="round" />
      <path d="M38 66h24l6 10h24l6-10h24v26a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6z" {...F} strokeWidth="2" />
    </g>
  ),
  done: (
    <g className="art-float">
      <rect x="46" y="16" width="68" height="84" rx="10" fill="white" stroke="var(--n-300)" strokeWidth="2" />
      <rect x="64" y="10" width="32" height="12" rx="5" {...F} strokeWidth="2" />
      {[38, 56, 74].map((y) => (
        <g key={y}>
          <rect x="56" y={y - 6} width="12" height="12" rx="3" fill="var(--b-600)" />
          <path d={`M59 ${y}l2.5 2.5 4.5-5`} stroke="white" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M74 ${y}h28`} stroke="var(--n-300)" strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
    </g>
  ),
  search: (
    <g className="art-float">
      <rect x="40" y="24" width="64" height="72" rx="8" fill="white" stroke="var(--n-300)" strokeWidth="2" />
      <path d="M52 42h40M52 52h28M52 62h34" stroke="var(--n-200)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="98" cy="70" r="18" fill="var(--b-50)" stroke="var(--b-600)" strokeWidth="4" />
      <path d="M111 83l14 14" stroke="var(--b-600)" strokeWidth="6" strokeLinecap="round" />
    </g>
  ),
  docs: (
    <g className="art-float">
      <path d="M44 34a6 6 0 0 1 6-6h18l6 7h36a6 6 0 0 1 6 6v50a6 6 0 0 1-6 6H50a6 6 0 0 1-6-6z" {...F} strokeWidth="2" />
      <rect x="58" y="18" width="44" height="52" rx="5" fill="white" stroke="var(--n-300)" strokeWidth="2" />
      <path d="M66 32h28M66 40h20M66 48h24" stroke="var(--n-300)" strokeWidth="3" strokeLinecap="round" />
      <path d="M44 52h72v39a6 6 0 0 1-6 6H50a6 6 0 0 1-6-6z" fill="var(--b-100)" stroke="var(--b-300)" strokeWidth="2" />
    </g>
  ),
  calendar: (
    <g className="art-float">
      <rect x="40" y="22" width="80" height="74" rx="10" fill="white" stroke="var(--n-300)" strokeWidth="2" />
      <path d="M40 32a10 10 0 0 1 10-10h60a10 10 0 0 1 10 10v8H40z" fill="var(--b-600)" />
      <path d="M58 16v12M102 16v12" stroke="var(--n-500)" strokeWidth="4" strokeLinecap="round" />
      {[0, 1, 2, 3].map((c) =>
        [0, 1, 2].map((r) => (
          <rect key={`${c}${r}`} x={50 + c * 16} y={50 + r * 14} width="10" height="8" rx="2" fill={c === 2 && r === 1 ? "var(--b-600)" : "var(--n-100)"} />
        )),
      )}
    </g>
  ),
  team: (
    <g className="art-float">
      <circle cx="58" cy="52" r="14" fill="var(--b-100)" stroke="var(--b-300)" strokeWidth="2" />
      <circle cx="102" cy="52" r="14" fill="var(--n-100)" stroke="var(--n-300)" strokeWidth="2" />
      <circle cx="80" cy="44" r="16" fill="white" stroke="var(--b-600)" strokeWidth="2.5" />
      <path d="M50 96c0-17 13-28 30-28s30 11 30 28" fill="var(--b-50)" stroke="var(--b-300)" strokeWidth="2" />
    </g>
  ),
};

/** Pick an illustration from an empty-state title, so existing pages get one without changes. */
export function artFor(title: string): ArtName {
  const t = title.toLowerCase();
  if (/(found|match|search|no results)/.test(t)) return "search";
  if (/(caught up|all done|all clear|nothing (due|pending|overdue)|no deadlines|paid|filed|clear)/.test(t)) return "done";
  if (/(document|file|upload|attachment|notice|udin|dsc)/.test(t)) return "docs";
  if (/(leave|calendar|holiday|due|sprint|period|month)/.test(t)) return "calendar";
  if (/(team|member|people|staff|user|portal)/.test(t)) return "team";
  return "inbox";
}
