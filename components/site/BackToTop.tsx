"use client";

export function BackToTop() {
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
      className="ds-press group inline-flex h-12 items-center gap-2 rounded-md border-[1.5px] border-line-strong px-[22px] text-button font-medium text-ink hover:border-ink"
    >
      Back to top
      <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-y-[3px]">↑</span>
    </button>
  );
}
