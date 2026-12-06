"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Nameplate, SeverityGauge, SeverityMarker } from "@/components/ds";

export interface HeroPhoto {
  src: string;
  alt: string;
  widthPx: number;
  heightPx: number;
  percentAreaRusted: number;
  outline: { coordinates: number[][][][] };
  gradeValue: number;
  severity: "S1" | "S2" | "S3" | "S4";
  confidence: "low" | "medium" | "high";
  /** Required for openly licensed photos: who took it and under what licence. */
  credit?: { text: string; href: string };
}

const path = (c: number[][][][]) => c.flatMap((p) => p.map((r) => r.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ") + " Z")).join(" ");

/** Counts up to the measured figure as the scan finishes. Shows the final value at once under reduced motion. */
function useCountUp(target: number, delayMs: number, durationMs: number) {
  const [v, setV] = useState(target);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setV(0);
    let raf = 0;
    const start = performance.now() + delayMs;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / durationMs));
      setV(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, delayMs, durationMs]);
  return v;
}

/**
 * The landing hero's photo: a viewfinder scan sweeps down the frame, the measured outline appears
 * behind it, then the reading lands with the area counting up to the measured value.
 */
export function HeroStage({ photo, children }: { photo: HeroPhoto; children: ReactNode }) {
  const pct = useCountUp(photo.percentAreaRusted, 2900, 900);
  return (
    <section aria-label="Anode" className="relative lg:grid lg:h-[calc(100svh-72px)] lg:max-h-[980px] lg:min-h-[680px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col items-center gap-8 px-4 pt-12 pb-14 text-center md:pt-20 md:pb-20 lg:items-start lg:justify-center lg:py-0 lg:pr-12 lg:pl-[max(48px,calc((100vw-1240px)/2+48px))] lg:text-left">
        {children}
      </div>
      <figure className="relative m-0 aspect-[4/5] w-full overflow-hidden bg-panel sm:aspect-[4/3] lg:aspect-auto lg:h-full">
        {/* The photo and its outline bleed 2% past the frame, so the outline's run along the photo edge is cropped away. */}
        <div className="absolute inset-[-2%]">
          {/* eslint-disable-next-line @next/next/no-img-element -- one fixed hero photo, cropped by the frame */}
          <img src={photo.src} alt={photo.alt} className="ds-hero-photo ds-settle absolute inset-0 size-full object-cover" fetchPriority="high" />
          <svg viewBox={`0 0 ${photo.widthPx} ${photo.heightPx}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="ds-scan-reveal ds-settle absolute inset-0 size-full">
            <path d={path(photo.outline.coordinates)} fill="var(--cobalt)" fillOpacity={0.14} stroke="var(--photo-mark)" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
            <path className="ds-outline-pulse ds-hero-pulse" pathLength={900} d={path(photo.outline.coordinates)} fill="none" stroke="var(--photo-mark)" strokeWidth={4} vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        {/* The scan: a bright line with a soft wake, top to bottom, once. */}
        <div aria-hidden="true" className="ds-scan pointer-events-none absolute inset-0">
          <span className="absolute inset-x-0 top-0 h-24 -translate-y-full bg-[linear-gradient(to_bottom,transparent,color-mix(in_srgb,var(--photo-mark)_22%,transparent))]" />
          <span className="absolute inset-x-0 top-0 h-[2px] bg-photo-mark shadow-[0_0_18px_2px_color-mix(in_srgb,var(--photo-mark)_70%,transparent)]" />
        </div>
        {["top-4 left-4 border-t-2 border-l-2 md:top-8 md:left-8", "top-4 right-4 border-t-2 border-r-2 md:top-8 md:right-8", "bottom-4 left-4 border-b-2 border-l-2 md:bottom-8 md:left-8", "right-4 bottom-4 border-r-2 border-b-2 md:right-8 md:bottom-8"].map((c) => (
          <span key={c} aria-hidden="true" className={`ds-corner absolute size-7 border-photo-mark ${c}`} />
        ))}
        {photo.credit && (
          <figcaption className="absolute right-4 bottom-4 max-w-[60%] text-right font-mono text-label text-photo-mark md:right-8 md:bottom-8 md:pr-10">
            <a href={photo.credit.href} target="_blank" rel="noreferrer" className="text-photo-mark underline-offset-2 hover:underline">
              {photo.credit.text}
            </a>
          </figcaption>
        )}
      </figure>
      {/* The reading straddles text and photo on desktop; on phones it tucks under the photo. */}
      <div className="px-4 lg:absolute lg:bottom-16 lg:left-[calc(100%*1/2.1+40px)] lg:px-0">
        <div className="ds-reading ds-grain relative mx-auto -mt-10 flex max-w-[540px] flex-col gap-4 rounded-md border border-line p-4 shadow-[0_24px_48px_-24px_color-mix(in_srgb,var(--ink)_45%,transparent)] md:p-5 lg:mt-0 lg:w-[min(520px,calc((100vw*1.1/2.1)-80px))]">
          <div className="flex flex-wrap gap-4">
            <Nameplate standard="ISO 4628-3" grade={photo.gradeValue} percentRusted={pct} />
            <SeverityGauge severity={photo.severity} confidence={photo.confidence} />
          </div>
          <SeverityMarker severity={photo.severity} />
        </div>
      </div>
    </section>
  );
}
