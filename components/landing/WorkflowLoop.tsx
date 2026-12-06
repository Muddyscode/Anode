"use client";

// "How it works", in the order an inspection actually runs, played as a loop on one real photo.
// Each step is a tab; the bar under the active tab is the timer and advances the loop when it fills.
// The loop waits until it is on screen, holds while a step has keyboard focus, stops on the pause button, and does not
// play at all under reduced motion.

import { useEffect, useRef, useState } from "react";
import { Nameplate, SeverityMarker } from "@/components/ds";
import { Icon } from "@/components/site/Icon";
import { mechanismName, recommendationText } from "@/lib/library";

export interface LoopPhoto {
  src: string;
  alt: string;
  widthPx: number;
  heightPx: number;
  percentAreaRusted: number;
  outline: { coordinates: number[][][][] };
  gradeValue: number;
  severity: "S1" | "S2" | "S3" | "S4";
}

const STEPS = [
  { title: "Photograph", body: "Square on, in even light, with a ruler or scale card in the frame." },
  { title: "Check", body: "A blurred, glary or unevenly lit photo is sent back before anything is graded." },
  { title: "Measure", body: "The vision model outlines every corroded patch and reports the percent of area rusted." },
  { title: "Grade", body: "Tested rules turn that percent into an ISO 4628-3 grade and a severity. The AI cannot change it." },
  { title: "Explain", body: "Claude ranks the likely mechanisms. Next steps come only from a fixed library." },
  { title: "Sign", body: "A qualified inspector reviews and signs. The PDF carries its fingerprint and is never edited." },
] as const;

const DURATION_MS = 3800;

const path = (c: number[][][][]) => c.flatMap((p) => p.map((r) => r.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ") + " Z")).join(" ");

function Stage({ step, photo }: { step: number; photo: LoopPhoto }) {
  const card = "ds-grain absolute rounded-md border border-line shadow-[0_24px_48px_-24px_color-mix(in_srgb,var(--ink)_45%,transparent)]";
  return (
    <div key={step} className="absolute inset-0">
      {step === 0 && (
        <>
          <span aria-hidden="true" className="ds-flash-shot absolute inset-0 bg-photo-mark" />
          <span aria-hidden="true" className="ds-reticle absolute top-1/2 left-1/2 size-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-photo-mark" />
        </>
      )}
      {step === 1 && (
        <ul className="absolute bottom-4 left-4 m-0 flex list-none flex-wrap gap-2 p-0 md:bottom-6 md:left-6">
          {["Sharp", "Even light", "No glare", "Scale reference"].map((c, i) => (
            <li key={c} className="ds-chip-in flex items-center gap-2 rounded-md bg-surface px-3 py-2 text-small font-medium text-ink" style={{ ["--i" as string]: i }}>
              <Icon name="check" size={16} />
              {c}
            </li>
          ))}
        </ul>
      )}
      {(step === 2 || step === 3) && (
        <svg viewBox={`0 0 ${photo.widthPx} ${photo.heightPx}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={`absolute top-[-2%] left-[-2%] h-[104%] w-[104%] ${step === 2 ? "ds-scan-reveal ds-loop-scan" : ""}`}>
          <path d={path(photo.outline.coordinates)} fill="var(--cobalt)" fillOpacity={0.16} stroke="var(--photo-mark)" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      {step === 2 && (
        <>
          <div aria-hidden="true" className="ds-scan ds-loop-scan pointer-events-none absolute inset-0">
            <span className="absolute inset-x-0 top-0 h-[2px] bg-photo-mark shadow-[0_0_18px_2px_color-mix(in_srgb,var(--photo-mark)_70%,transparent)]" />
          </div>
          <span className="ds-chip-in absolute bottom-4 left-4 rounded-md bg-surface px-3 py-2 font-mono text-readout text-ink md:bottom-6 md:left-6" style={{ ["--i" as string]: 6 }}>
            {photo.percentAreaRusted.toFixed(2)}% area rusted
          </span>
        </>
      )}
      {step === 3 && (
        <div className={`${card} ds-chip-in right-4 bottom-4 left-4 flex flex-col gap-3 p-3 md:right-auto md:bottom-6 md:left-6 md:w-[400px] md:p-4`}>
          <Nameplate standard="ISO 4628-3" grade={photo.gradeValue} percentRusted={photo.percentAreaRusted} />
          <SeverityMarker severity={photo.severity} />
        </div>
      )}
      {step === 4 && (
        <div className={`${card} ds-chip-in right-4 bottom-4 left-4 flex flex-col gap-3 p-4 md:right-auto md:bottom-6 md:left-6 md:w-[440px] md:p-5`}>
          <ol className="m-0 flex list-none flex-col gap-2 p-0">
            {["coating_breakdown_underfilm", "uniform"].map((m, i) => (
              <li key={m} className="ds-chip-in flex items-baseline gap-3 text-body text-ink" style={{ ["--i" as string]: i + 1 }}>
                <span className="font-mono text-readout text-muted">{i + 1}</span>
                {mechanismName(m)}
              </li>
            ))}
          </ol>
          <p className="ds-chip-in m-0 border-t border-line pt-3 text-small text-muted" style={{ ["--i" as string]: 3 }}>
            Next: {recommendationText("refer_qualified_inspector")}
          </p>
        </div>
      )}
      {step === 5 && (
        <div className={`${card} ds-chip-in right-4 bottom-4 left-4 flex flex-col gap-3 p-4 md:right-auto md:bottom-6 md:left-6 md:w-[400px] md:p-5`}>
          <div className="flex items-center justify-between gap-3">
            <span className="text-body font-medium text-ink">Report ANO-0001</span>
            <span className="ds-stamp flex items-center gap-1 rounded-sm border border-ink px-2 py-[2px] font-mono text-label text-ink uppercase">
              <Icon name="check" size={14} /> Signed
            </span>
          </div>
          <svg viewBox="0 0 240 48" className="h-12 w-60 text-ink" aria-hidden="true">
            <path className="ds-sign" pathLength={1} d="M4 34c10-18 18-26 22-20s-8 24-2 22 14-26 20-22-4 18 2 18 10-14 16-12 0 12 6 10 12-16 20-14 2 14 10 12 14-10 22-8 10 6 20 4 26-8 40-6 30 4 54 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="font-mono text-label text-muted">SHA-256 3f9a 0c41 …</span>
        </div>
      )}
    </div>
  );
}

export function WorkflowLoop({ photo }: { photo: LoopPhoto }) {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const r = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(r);
    if (r) setPaused(true);
    const el = root.current;
    if (!el || !("IntersectionObserver" in window)) return setVisible(true);
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const running = visible && !paused && !hold;
  const go = (i: number) => setStep((i + STEPS.length) % STEPS.length);

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const next = e.key === "ArrowDown" || e.key === "ArrowRight" ? i + 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? STEPS.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const n = (next + STEPS.length) % STEPS.length;
    go(n);
    tabs.current[n]?.focus();
  };

  return (
    <div
      ref={root}
      onFocusCapture={() => setHold(true)}
      onBlurCapture={() => setHold(false)}
      className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16"
    >
      <div className="order-2 flex flex-col gap-4 lg:order-1">
        <div role="tablist" aria-label="Steps of an inspection" aria-orientation="vertical" className="flex flex-col">
          {STEPS.map((s, i) => {
            const on = i === step;
            return (
              <button
                key={s.title}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`loop-tab-${i}`}
                aria-selected={on}
                aria-controls="loop-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => go(i)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={`group relative flex flex-col gap-1 border-t border-line py-4 text-left transition-colors duration-300 ${on ? "text-ink" : "text-muted hover:text-ink"}`}
              >
                <span className="flex items-baseline gap-4">
                  <span className="w-6 font-mono text-readout">{i + 1}</span>
                  <span className="text-title">{s.title}</span>
                </span>
                <span className={`grid pl-10 transition-[grid-template-rows,opacity] duration-500 motion-reduce:transition-none ${on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                  <span className="overflow-hidden text-card text-muted">{s.body}</span>
                </span>
                {on && (
                  <span aria-hidden="true" className="absolute inset-x-0 top-[-1px] h-[2px] overflow-hidden">
                    <span
                      key={`${step}-${reduced}`}
                      onAnimationEnd={() => go(step + 1)}
                      className="ds-timer block h-full origin-left bg-ink"
                      style={{ animationDuration: `${DURATION_MS}ms`, animationPlayState: running ? "running" : "paused", ...(reduced ? { animation: "none", transform: "scaleX(1)" } : {}) }}
                    />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          className="ds-press flex h-10 w-fit items-center gap-2 rounded-md border border-line px-3 text-small font-medium text-ink hover:border-line-strong"
        >
          <Icon name={paused ? "play" : "pause"} size={16} />
          {paused ? "Play the steps" : "Pause the steps"}
        </button>
      </div>

      <div
        id="loop-panel"
        role="tabpanel"
        aria-labelledby={`loop-tab-${step}`}
        aria-live={paused ? "polite" : "off"}
        className="relative order-1 aspect-[4/3] overflow-hidden rounded-md bg-panel lg:order-2 lg:aspect-[3/2] lg:self-start"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- one fixed photo under the overlays */}
        <img src={photo.src} alt={photo.alt} loading="lazy" className={`absolute top-[-2%] left-[-2%] h-[104%] w-[104%] max-w-none object-cover transition-[filter,transform] duration-700 ${step === 0 ? "scale-[1.04] saturate-[0.85]" : "scale-100"}`} />
        {["top-3 left-3 border-t-2 border-l-2", "top-3 right-3 border-t-2 border-r-2", "bottom-3 left-3 border-b-2 border-l-2", "right-3 bottom-3 border-r-2 border-b-2"].map((c) => (
          <span key={c} aria-hidden="true" className={`absolute size-6 border-photo-mark transition-opacity duration-500 ${c} ${step <= 1 ? "opacity-100" : "opacity-0"}`} />
        ))}
        <Stage step={step} photo={photo} />
        <span className="sr-only">
          Step {step + 1} of {STEPS.length}: {STEPS[step]?.title}. {STEPS[step]?.body}
        </span>
      </div>
    </div>
  );
}
