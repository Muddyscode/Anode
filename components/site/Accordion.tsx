// Native <details> accordions: secondary content stays one click away and works without script.

import type { ReactNode } from "react";

export function Accordion({ items, className = "" }: { items: { title: ReactNode; body: ReactNode; open?: boolean }[]; className?: string }) {
  return (
    <div className={`flex flex-col border-b border-line ${className}`}>
      {items.map((it, i) => (
        <details key={i} className="ds-acc group border-t border-line" open={it.open}>
          <summary className="flex items-center justify-between gap-6 py-5 text-title text-ink transition-colors hover:text-muted md:py-6">
            <span>{it.title}</span>
            <span aria-hidden="true" className="ds-acc-mark flex size-8 shrink-0 items-center justify-center rounded-full border border-line text-ink transition-colors group-hover:border-line-strong">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M7 1v12M1 7h12" />
              </svg>
            </span>
          </summary>
          <div className="ds-acc-body pb-6 text-card text-muted md:pr-14">{it.body}</div>
        </details>
      ))}
    </div>
  );
}
