"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export type Cta = { href: string; label: string; external?: boolean };

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A call to action: an in-app link, or an outside one such as WhatsApp. */
export function Action({ to, className, children }: { to: Cta; className: string; children?: ReactNode }) {
  const body = (
    <>
      {to.label}
      {children}
    </>
  );
  return to.external ? (
    <a href={to.href} target="_blank" rel="noopener" className={className}>{body}</a>
  ) : (
    <Link href={to.href} className={className}>{body}</Link>
  );
}
