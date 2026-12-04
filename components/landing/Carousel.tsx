"use client";

import { useRef, type ReactNode } from "react";

/**
 * A horizontal strip you can drag with a mouse, swipe on touch, or scroll with the keyboard.
 * Cards snap into place; the strip runs off the right edge of the screen.
 */
export function Carousel({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  return (
    <div
      ref={ref}
      role="region"
      aria-label={label}
      tabIndex={0}
      className="flex cursor-grab snap-x snap-mandatory gap-6 overflow-x-auto pr-4 pb-4 [scrollbar-width:none] active:cursor-grabbing md:pr-12 [&::-webkit-scrollbar]:hidden"
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false };
        ref.current.style.scrollSnapType = "none";
        ref.current.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || !ref.current) return;
        const dx = e.clientX - d.x;
        if (Math.abs(dx) > 3) d.moved = true;
        ref.current.scrollLeft = d.left - dx;
      }}
      onPointerUp={(e) => {
        if (!ref.current || !drag.current) return;
        ref.current.releasePointerCapture(e.pointerId);
        const left = ref.current.scrollLeft;
        ref.current.style.scrollSnapType = "";
        ref.current.scrollLeft = left;
        drag.current = null;
      }}
      onClickCapture={(e) => {
        if (drag.current?.moved) e.preventDefault();
      }}
    >
      {children}
    </div>
  );
}
