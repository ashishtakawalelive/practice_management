/*
 * A tiny isometric drawing kit. Everything renders to plain SVG on the server: no WebGL, no image downloads,
 * sharp at any size, and every colour is a theme variable. Shading is done in landing.css (.iso-t / -l / -r).
 */
import type { CSSProperties, ReactNode } from "react";

/** Pixels per grid unit. */
const U = 16;
type Pt = [number, number];

/** Grid position → picture position. x runs down-right, y runs down-left, z goes up. */
export const at = (x: number, y: number, z = 0): Pt => [(x - y) * U, ((x + y) * U) / 2 - z * U];

const n = (v: number) => Number(v.toFixed(1));
const pts = (...list: Pt[]) => list.map(([a, b]) => `${n(a)},${n(b)}`).join(" ");
const ink = (fill: string, extra?: CSSProperties) => ({ "--c": fill, ...extra }) as CSSProperties;

type BoxProps = { x: number; y: number; z?: number; w: number; d: number; h: number; fill?: string; soft?: number; className?: string; style?: CSSProperties };

/** A solid block. `soft` rounds its corners. */
export function Box({ x, y, z = 0, w, d, h, fill = "var(--paper)", soft = 2, className, style }: BoxProps) {
  const t = z + h;
  return (
    <g className={className} style={ink(fill, style)} strokeLinejoin="round" strokeWidth={soft}>
      <polygon className="iso-l" points={pts(at(x, y + d, t), at(x + w, y + d, t), at(x + w, y + d, z), at(x, y + d, z))} />
      <polygon className="iso-r" points={pts(at(x + w, y + d, t), at(x + w, y, t), at(x + w, y, z), at(x + w, y + d, z))} />
      <polygon className="iso-t" points={pts(at(x, y, t), at(x + w, y, t), at(x + w, y + d, t), at(x, y + d, t))} />
    </g>
  );
}

/** A coin, cup or pillar standing on (x, y). */
export function Disc({ x, y, z = 0, r, h, fill = "var(--paper)", className, style }: { x: number; y: number; z?: number; r: number; h: number; fill?: string; className?: string; style?: CSSProperties }) {
  const [cx, cy] = at(x, y, z + h);
  const rx = n(r * U * Math.SQRT2);
  const ry = n(rx / 2);
  return (
    <g className={className} style={ink(fill, style)} strokeWidth="1">
      <path className="iso-l" d={`M${n(cx - rx)} ${n(cy)}v${n(h * U)}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${n(-h * U)}z`} />
      <ellipse className="iso-t" cx={n(cx)} cy={n(cy)} rx={rx} ry={ry} />
    </g>
  );
}

/** Draw flat on the side that faces down-left. Origin: its top-left corner. One unit = one pixel. */
export function OnLeft({ x, y, z, children }: { x: number; y: number; z: number; children: ReactNode }) {
  const [e, f] = at(x, y, z);
  return <g transform={`matrix(1 .5 0 1 ${n(e)} ${n(f)})`}>{children}</g>;
}

/** Draw flat on the side that faces down-right. Origin: its top-left corner. */
export function OnRight({ x, y, z, children }: { x: number; y: number; z: number; children: ReactNode }) {
  const [e, f] = at(x, y, z);
  return <g transform={`matrix(1 -.5 0 1 ${n(e)} ${n(f)})`}>{children}</g>;
}

/** Draw flat on top. Origin: the far corner. */
export function OnTop({ x, y, z, children }: { x: number; y: number; z: number; children: ReactNode }) {
  const [e, f] = at(x, y, z);
  return <g transform={`matrix(1 .5 -1 .5 ${n(e)} ${n(f)})`}>{children}</g>;
}

/** Keep children upright, placed at a grid position. */
export function Upright({ x, y, z = 0, children }: { x: number; y: number; z?: number; children: ReactNode }) {
  const [e, f] = at(x, y, z);
  return <g transform={`translate(${n(e)} ${n(f)})`}>{children}</g>;
}

const SKIN = ["#e0a983", "#c58a63", "#a86d4b"];

/** A small office person. `sit` hides the legs behind a desk. */
export function Person({ x, y, z = 0, shirt = "var(--b-600)", skin = 0, long = false, className }: { x: number; y: number; z?: number; shirt?: string; skin?: 0 | 1 | 2; long?: boolean; className?: string }) {
  return (
    <Upright x={x} y={y} z={z}>
      <ellipse cx="0" cy="1" rx="15" ry="7.5" className="iso-shadow" />
      <g transform="scale(1.16)">
      <g className={className}>
        <path d="M-10.5 -1V-16a10.5 10.5 0 0 1 21 0V-1a10.5 5.2 0 0 1-21 0z" fill={shirt} />
        <path d="M2 4.2A10.5 5.2 0 0 0 10.5 -1V-16A10.5 10.5 0 0 0 2 -26.3z" className="iso-dim" />
        {long && <path d="M-9.6 -33c0-13 19.2-13 19.2 0v10c0 3-4 4-6 2l-6.6-3-6.6 3c-2 2 0 1 0-12z" fill="#2c1f38" />}
        <circle cx="0" cy="-33" r="9" fill={SKIN[skin]} />
        <path d="M-9.4 -33c-1-13 19.8-13.5 18.8-.2-1.5-3.2-4.8-5.3-9.4-5.6-4.6.3-8 2.5-9.4 5.8z" fill="#2c1f38" />
      </g>
      </g>
    </Upright>
  );
}

/** A pot plant, for a bit of life. */
export function Plant({ x, y }: { x: number; y: number }) {
  return (
    <>
      <Disc x={x} y={y} r={0.42} h={0.7} fill="#c98a5e" />
      <Upright x={x} y={y} z={0.7}>
        <path d="M0 1C-13 -4-15 -17-12 -22-4 -19 0 -10 0 1zM0 1C13 -4 15 -17 12 -22 4 -19 0 -10 0 1z" fill="#4f9d74" />
        <path d="M0 1C-7 -9-5 -23 0 -29 5 -23 7 -9 0 1z" fill="#66b68a" />
      </Upright>
    </>
  );
}

/** The floating tile a scene stands on. */
export function Platform({ size = 8 }: { size?: number }) {
  const [, cy] = at(size / 2, size / 2);
  return (
    <>
      <ellipse cx="0" cy={n(cy + 24)} rx={n(size * U * 0.82)} ry={n(size * U * 0.39)} className="iso-float" />
      <Box x={0} y={0} z={-0.95} w={size} d={size} h={0.7} fill="var(--b-200)" soft={12} />
      <Box x={0} y={0} z={-0.24} w={size} d={size} h={0.24} fill="var(--ground)" soft={12} />
    </>
  );
}
