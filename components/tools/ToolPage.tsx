import type { ReactNode } from "react";
import { LEAD } from "@/components/app/ui";

/** A tool: title and what it is for, inputs on the left, the answer pinned on the right, then the method. */
export function ToolPage({ title, lead, inputs, result, method }: { title: string; lead: ReactNode; inputs: ReactNode; result: ReactNode; method: ReactNode }) {
  return (
    <main className="mx-auto flex max-w-[1240px] flex-col gap-16 px-4 pt-12 pb-32 md:px-12 md:pt-20">
      <div className="ds-enter flex max-w-[760px] flex-col gap-5">
        <h1 className="m-0 text-balance text-[40px] leading-[44px] font-bold tracking-[-0.04em] text-ink md:text-[60px] md:leading-[62px]">{title}</h1>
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
        <h2 id="method" className="m-0 text-[28px] leading-[32px] font-bold tracking-[-0.03em] text-ink">How it is worked out</h2>
        <div className={`flex flex-col gap-4 ${LEAD} text-muted [&_strong]:font-semibold [&_strong]:text-ink`}>{method}</div>
      </section>
    </main>
  );
}

/** The big answer in a tool's result panel: a mono figure with its unit. */
export function Figure({ value, unit, label }: { value: string; unit?: string; label: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-mono text-label text-muted uppercase">{label}</span>
      <span className="flex items-baseline gap-2 text-ink">
        <span className="font-mono text-[56px] leading-[56px] font-medium tracking-[-0.05em] tabular-nums md:text-[72px] md:leading-[72px]">{value}</span>
        {unit && <span className="font-mono text-[18px] text-muted">{unit}</span>}
      </span>
    </div>
  );
}
