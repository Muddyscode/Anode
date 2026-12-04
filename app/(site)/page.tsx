import Link from "next/link";
import { Nameplate, PhotoFrame, SeverityGauge, SeverityMarker } from "@/components/ds";
import { Reveal } from "@/components/landing/Reveal";
import { Carousel } from "@/components/landing/Carousel";
import { Preloader } from "@/components/landing/Preloader";
import samples from "@/lib/vision/samples.json";

type Sample = {
  src: string;
  widthPx: number;
  heightPx: number;
  percentAreaRusted: number;
  outline: { coordinates: number[][][][] };
  gradeValue: number;
  severity: "S1" | "S2" | "S3" | "S4";
  confidence: "low" | "medium" | "high";
};
const S = samples as unknown as Record<"sample-light" | "sample-moderate" | "sample-severe", Sample>;
const hero = S["sample-moderate"];

const LEAD = "text-[18px] leading-[28px]";
const H2 = "m-0 text-balance text-[34px] leading-[38px] font-bold tracking-[-0.035em] text-ink md:text-[48px] md:leading-[52px]";

const path = (c: number[][][][]) => c.flatMap((p) => p.map((r) => r.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ") + " Z")).join(" ");

function Cta({ href, children, secondary = false }: { href: string; children: React.ReactNode; secondary?: boolean }) {
  return (
    <Link
      href={href}
      className={`ds-press inline-flex h-12 items-center gap-2 rounded-md px-[22px] font-sans text-button whitespace-nowrap no-underline ${
        secondary ? "border-[1.5px] border-line-strong font-medium text-ink hover:border-ink" : "bg-cobalt text-on-cobalt"
      }`}
    >
      {children}
    </Link>
  );
}

const STEPS = [
  { n: "01", title: "Measure", body: "A vision model outlines every corroded patch and reports the percent of area rusted, with how sure it is." },
  { n: "02", title: "Grade", body: "Plain, tested rules turn that number into an ISO 4628-3 grade and a severity from S1 to S4. Same photo, same grade, every time." },
  { n: "03", title: "Explain", body: "Claude ranks the likely mechanisms from the photo and your answers, and picks next steps from a fixed library. It cannot touch the grade." },
];

const ENGINEERING = [
  ["/tools/rust-grade", "Rust grade explorer", "Slide the rusted area and watch Ri, severity and escalations move, on the app's own rules."],
  ["/tools/remaining-life", "Remaining life", "Corrosion rates and the next inspection date from thickness readings, in mm or inches."],
  ["/tools/galvanic", "Galvanic couple check", "Which metal corrodes in a dissimilar joint, by how much, and what the area ratio does."],
  ["/methods", "Methods and limits", "Every threshold, the model card, what the AI may and may not do, and what Anode cannot see."],
] as const;

const ESCALATES = [
  ["Low confidence", "never produces a cosmetic verdict. It raises the severity one step instead."],
  ["Critical findings", "always go to a qualified inspector before anyone acts."],
  ["Injury risk", "sends even a cosmetic finding to a human."],
  ["Insulation", "hides the steel, so corrosion under it is always flagged."],
  ["Pitting on pressure equipment", "needs thickness readings and an inspector's judgement."],
  ["Possible cracks", "are never graded from a photo."],
];

export default function Landing() {
  return (
    <>
      <Preloader />


      <main>
        <section className="mx-auto flex max-w-[960px] flex-col items-center gap-8 px-4 pt-12 pb-16 text-center md:pt-24 md:pb-20">
          <h1 className="ds-rise m-0 text-balance text-[44px] leading-[46px] font-bold tracking-[-0.045em] text-ink md:text-[72px] md:leading-[72px]" style={{ ["--i" as string]: 0 }}>
            Rust is a measurement, not a guess.
          </h1>
          <p className={`ds-rise m-0 max-w-[620px] ${LEAD} text-muted`} style={{ ["--i" as string]: 1 }}>
            Photograph corroded coated steel. Anode outlines the rust, grades it against ISO 4628-3, ranks what is causing it and drafts the report. A qualified inspector signs it.
          </p>
          <div className="ds-rise flex flex-wrap justify-center gap-3" style={{ ["--i" as string]: 2 }}>
            <Cta href="/capture">
              Start an inspection <span className="ds-arrow" aria-hidden="true">→</span>
            </Cta>
            <Cta href="/assets" secondary>Try it with sample photos</Cta>
          </div>
        </section>

        {/* The photo runs edge to edge; the reading sits on it. */}
        <section aria-label="A graded inspection photo" className="ds-rise relative" style={{ ["--i" as string]: 3 }}>
          <figure className="relative m-0 aspect-[4/5] w-full overflow-hidden sm:aspect-[4/3] md:aspect-[21/9]">
            {/* eslint-disable-next-line @next/next/no-img-element -- static sample, cropped by the frame */}
            <img src={hero.src} alt="Painted steel with a rust patch, its outline traced in white" className="ds-settle absolute inset-0 size-full object-cover" />
            <svg viewBox={`0 0 ${hero.widthPx} ${hero.heightPx}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="ds-settle absolute inset-0 size-full">
              <path className="ds-outline-draw" pathLength={900} d={path(hero.outline.coordinates)} fill="var(--cobalt)" fillOpacity={0.14} stroke="var(--photo-mark)" strokeWidth={2.5} vectorEffect="non-scaling-stroke" style={{ animationDelay: "1.2s" }} />
            </svg>
            <span aria-hidden="true" className="absolute top-4 left-4 size-6 border-t-2 border-l-2 border-photo-mark md:top-8 md:left-12" />
            <span aria-hidden="true" className="absolute top-4 right-4 size-6 border-t-2 border-r-2 border-photo-mark md:top-8 md:right-12" />
            <span aria-hidden="true" className="absolute bottom-4 left-4 size-6 border-b-2 border-l-2 border-photo-mark md:bottom-8 md:left-12" />
            <span aria-hidden="true" className="absolute right-4 bottom-4 size-6 border-r-2 border-b-2 border-photo-mark md:right-12 md:bottom-8" />
          </figure>
          <div className="mx-auto max-w-[1240px] px-4 md:px-12">
            <div className="ds-grain relative -mt-10 flex flex-col gap-4 rounded-md border border-line p-4 shadow-[0_24px_48px_-24px_color-mix(in_srgb,var(--ink)_45%,transparent)] md:-mt-36 md:w-[540px] md:p-5">
              <div className="flex flex-wrap gap-4">
                <Nameplate standard="ISO 4628-3" grade={hero.gradeValue} percentRusted={hero.percentAreaRusted} />
                <SeverityGauge severity={hero.severity} confidence={hero.confidence} />
              </div>
              <SeverityMarker severity={hero.severity} />
            </div>
          </div>
        </section>

        <section id="how" aria-labelledby="how-title" className="mx-auto flex max-w-[1240px] scroll-mt-8 flex-col gap-12 px-4 py-24 md:px-12 md:py-32">
          <Reveal as="h2" id="how-title" className={`${H2} max-w-[760px]`}>
            The AI is split in three, so each part can be checked on its own.
          </Reveal>
          <ol className="m-0 grid list-none gap-12 p-0 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.n} index={i} className="flex flex-col gap-4 border-t-2 border-ink pt-6">
                <span className="font-mono text-[44px] leading-[46px] font-medium tracking-[-0.04em] text-muted">{s.n}</span>
                <h3 className="m-0 text-[28px] leading-[32px] font-bold tracking-[-0.03em] text-ink">{s.title}</h3>
                <p className={`m-0 ${LEAD} text-muted`}>{s.body}</p>
              </Reveal>
            ))}
          </ol>
        </section>

        <section aria-labelledby="samples-title" className="flex flex-col gap-12 py-12 md:py-16">
          <div className="mx-auto flex w-full max-w-[1240px] flex-wrap items-end justify-between gap-6 px-4 md:px-12">
            <Reveal as="h2" id="samples-title" className={`${H2} max-w-[620px]`}>Same rules, every photo.</Reveal>
            <Reveal as="p" index={1} className={`m-0 max-w-[420px] ${LEAD} text-muted`}>Three sample surfaces, measured and graded live by the app. Drag to compare.</Reveal>
          </div>
          <div className="pl-4 md:pl-[max(48px,calc((100vw-1240px)/2+48px))]">
            <Carousel label="Sample photos with their grades">
              {(["sample-light", "sample-moderate", "sample-severe"] as const).map((k) => {
                const s = S[k];
                return (
                  <article key={k} className="flex w-[84vw] shrink-0 snap-start flex-col gap-4 select-none md:w-[600px]">
                    <PhotoFrame src={s.src} alt={`Sample surface graded Ri ${s.gradeValue}`} widthPx={s.widthPx} heightPx={s.heightPx} outline={s.outline.coordinates} state="measured" caption={`Ri ${s.gradeValue} / ${s.percentAreaRusted.toFixed(2)}% rusted`} />
                    <SeverityMarker severity={s.severity} animate={false} />
                  </article>
                );
              })}
            </Carousel>
          </div>
        </section>

        <section aria-labelledby="esc-title" className="mx-auto grid max-w-[1240px] gap-12 px-4 py-24 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:px-12 md:py-32">
          <Reveal className="flex flex-col gap-6 md:sticky md:top-28 md:self-start">
            <h2 id="esc-title" className={H2}>It escalates instead of guessing.</h2>
            <p className={`m-0 ${LEAD} text-muted`}>
              Anode never certifies an asset as safe. When the photo cannot carry the decision, the finding goes to a person, and the report records who acknowledged it.
            </p>
          </Reveal>
          <ul className="m-0 flex list-none flex-col p-0">
            {ESCALATES.map(([t, b], i) => (
              <Reveal as="li" key={t} index={i % 3} className="flex flex-col gap-1 border-t border-line py-6 first:border-t-0 first:pt-0 md:flex-row md:gap-6">
                <span className="shrink-0 text-[20px] leading-[28px] font-semibold tracking-[-0.02em] text-ink md:w-[260px]">{t}</span>
                <span className={`${LEAD} text-muted`}>{b}</span>
              </Reveal>
            ))}
          </ul>
        </section>

        <section aria-labelledby="tools-title" className="mx-auto flex max-w-[1240px] flex-col gap-12 px-4 py-24 md:px-12 md:py-32">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <Reveal as="h2" id="tools-title" className={`${H2} max-w-[680px]`}>Built for the people who sign.</Reveal>
            <Reveal as="p" index={1} className={`m-0 max-w-[440px] ${LEAD} text-muted`}>Free engineering tools and a methods page with every threshold the app uses. No black box.</Reveal>
          </div>
          <ul className="m-0 grid list-none gap-px overflow-hidden rounded-md border border-line bg-line p-0 md:grid-cols-2">
            {ENGINEERING.map(([href, t, b], i) => (
              <Reveal as="li" key={href} index={i % 2} className="bg-surface">
                <Link href={href} className="group flex h-full flex-col gap-3 p-6 text-ink no-underline transition-colors duration-300 hover:bg-panel md:p-8">
                  <span className="flex items-center justify-between gap-4 text-[24px] leading-[30px] font-bold tracking-[-0.025em]">
                    {t}
                    <span aria-hidden="true" className="text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-ink">→</span>
                  </span>
                  <span className="text-[16px] leading-[24px] text-muted">{b}</span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </section>

        <section className="mx-auto flex max-w-[960px] flex-col items-center gap-8 px-4 pt-12 pb-32 text-center">
          <h2 className={H2}>Grade your first photo in a minute.</h2>
          <p className={`m-0 max-w-[560px] ${LEAD} text-muted`}>Free, in the browser, and everything stays on your device. Pit depth and wall loss still need a gauge: Anode will tell you when.</p>
          <Cta href="/capture">
            Start an inspection <span className="ds-arrow" aria-hidden="true">→</span>
          </Cta>
        </section>
      </main>
    </>
  );
}
