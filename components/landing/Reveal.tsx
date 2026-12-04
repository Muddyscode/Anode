"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

/**
 * Rises into place when scrolled into view. Server-rendered visible; only content that starts
 * below the fold is hidden (armed) once JavaScript runs, so nothing is lost without it.
 */
export function Reveal({
  children,
  as: Tag = "div",
  index = 0,
  className = "",
  letters = false,
  ...rest
}: {
  children: ReactNode;
  as?: ElementType;
  index?: number;
  className?: string;
  letters?: boolean;
} & Record<string, unknown>) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return; // already on screen
    el.dataset.armed = "";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          el.dataset.in = "";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`${letters ? "ds-letters" : "ds-reveal"} ${className}`} style={{ "--i": index } as CSSProperties} {...rest}>
      {children}
    </Tag>
  );
}
