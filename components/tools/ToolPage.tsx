import type { ReactNode } from "react";
import { LEAD } from "@/components/app/ui";

/** A tool: title and what it is for, inputs on the left, the answer pinned on the right, then the method. */
export function ToolPage({ title, lead, inputs, result, method }: { title: string; lead: ReactNode; inputs: ReactNode; result: ReactNode; method: ReactNode }) {
  return (
    <main className="mx-auto flex max-w-[1240px] flex-col gap-16 px-4 pt-12 pb-32 md:px-12 md:pt-20">
      <div className="ds-enter flex max-w-[760px] flex-col gap-5">
        <h1 className="m-0 text-display text-ink md:text-hero">{title}</h1>
        <p className={`m-0 ${LEAD} text-muted`}>{lead}</p>
      </div>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
        <div role="group" aria-label="Inputs" className="ds-stagger flex flex-col gap-8">
          {inputs}
        </div>
        <section aria-label="Result" aria-live="polite" className="ds-enter lg:sticky lg:top-24">
          {result}
        </section>
      </div>
      <section aria-labelledby="method" className="flex max-w-[760px] flex-col gap-6 border-t border-line pt-10">
        <h2 id="method" className="m-0 text-headline text-ink">How it is worked out</h2>
        <div className={`flex flex-col gap-4 ${LEAD} text-muted [&_strong]:font-medium [&_strong]:text-ink`}>{method}</div>
      </section>
    </main>
  );
}

/** The big answer in a tool's result panel: a mono figure with its unit. */
export function Figure({ value, unit, label }: { value: string; unit?: string; label: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-body text-muted">{label}</span>
      <span className="flex items-baseline gap-2 text-ink">
        <span className="font-mono text-display font-medium tracking-[-0.05em] tabular-nums md:text-hero md:tracking-[-0.06em]">{value}</span>
        {unit && <span className="text-lead text-muted">{unit}</span>}
      </span>
    </div>
  );
}
