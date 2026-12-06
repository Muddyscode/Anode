"use client";

// The primary call to action. On hover or keyboard focus the label rolls up to a line that reads
// like the win ("One photo to a grade") and the arrow turns into a tick. The accessible name stays
// the plain label, so screen readers and tests hear one stable name.

import Link from "next/link";
import { Icon } from "./Icon";

export function WinLink({
  href,
  label,
  win,
  size = "md",
  className = "",
}: {
  href: string;
  label: string;
  win: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const h = size === "sm" ? "h-10 px-[14px] text-small" : "h-12 px-[22px] text-card";
  return (
    <Link
      href={href}
      aria-label={label}
      className={`ds-press ds-win group inline-flex items-center gap-2 overflow-hidden rounded-md bg-cobalt font-medium whitespace-nowrap text-on-cobalt no-underline ${h} ${className}`}
    >
      <span className="grid overflow-hidden">
        <span className="ds-win-a [grid-area:1/1]">{label}</span>
        <span className="ds-win-b [grid-area:1/1]" aria-hidden="true">
          {win}
        </span>
      </span>
      <span className="relative grid size-[18px] place-items-center overflow-hidden" aria-hidden="true">
        <span className="ds-win-a [grid-area:1/1]">
          <Icon name="arrow" size={18} />
        </span>
        <span className="ds-win-b [grid-area:1/1]">
          <Icon name="check" size={18} />
        </span>
      </span>
    </Link>
  );
}
