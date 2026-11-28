import { CheckCircle2 } from "lucide-react";

const PARTICLES = [
  { dx: "0px", dy: "-30px", c: "bg-acid-400" },
  { dx: "26px", dy: "-16px", c: "bg-brand-500" },
  { dx: "28px", dy: "14px", c: "bg-acid-400" },
  { dx: "0px", dy: "30px", c: "bg-brand-400" },
  { dx: "-26px", dy: "15px", c: "bg-acid-400" },
  { dx: "-27px", dy: "-15px", c: "bg-brand-500" },
];

/**
 * Exaggerated feedback for the one moment that matters most: a filing approved.
 * When `celebrate` is true (just filed), the tick pops to 1.5× with a spring and particles shoot out.
 */
export function FiledBurst({ celebrate }: { celebrate: boolean }) {
  return (
    <span className="relative inline-flex h-5 w-5 items-center justify-center">
      <CheckCircle2 className={celebrate ? "burst-pop h-5 w-5" : "h-5 w-5"} />
      {celebrate &&
        PARTICLES.map((p, i) => (
          <span
            key={i}
            aria-hidden
            className={`burst-particle absolute h-1.5 w-1.5 rounded-full ${p.c}`}
            style={{ "--dx": p.dx, "--dy": p.dy, animationDelay: `${60 + i * 25}ms` } as React.CSSProperties}
          />
        ))}
    </span>
  );
}
