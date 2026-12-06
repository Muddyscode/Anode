import Link from "next/link";
import { HeroStage } from "@/components/landing/HeroStage";
import { Preloader } from "@/components/landing/Preloader";
import { Reveal } from "@/components/landing/Reveal";
import { WorkflowLoop } from "@/components/landing/WorkflowLoop";
import { Accordion } from "@/components/site/Accordion";
import { Icon } from "@/components/site/Icon";
import { WinLink } from "@/components/site/WinLink";
import { TOOL_GROUPS } from "@/lib/nav";
import samples from "@/lib/vision/samples.json";

type Measured = {
  src: string;
  widthPx: number;
  heightPx: number;
  percentAreaRusted: number;
  outline: { coordinates: number[][][][] };
  gradeValue: number;
  severity: "S1" | "S2" | "S3" | "S4";
  confidence: "low" | "medium" | "high";
};
const PAINT_LOSS = (samples as unknown as Record<string, Measured>)["paint-loss"]!;
const PAINT_LOSS_ALT = "Steel plate where blue paint has torn away, the rust around it traced in white";

const LEAD = "text-lead";
const H2 = "m-0 text-headline text-ink md:text-display";
const SECTION = "mx-auto max-w-[1240px] px-4 py-24 md:px-12 md:py-32";

const ESCALATES = [
  ["Low confidence", "Never produces a cosmetic verdict. The severity goes up one step instead, and a person looks."],
  ["Critical findings", "Always go to a qualified inspector before anyone acts on them."],
  ["Injury risk", "If a failure could hurt someone, even a cosmetic finding is sent to a human."],
  ["Insulation", "Hides the steel, so corrosion under insulation is always flagged for a strip-and-look."],
  ["Pitting on pressure equipment", "Needs thickness readings and an inspector’s judgement, not a photo."],
  ["Possible cracks", "Are never graded from a photo. Anode asks for dye-penetrant or magnetic-particle testing."],
] as const;

const FAQ = [
  ["Does Anode replace the inspector?", "No. It screens and drafts. A qualified inspector reviews every finding, acknowledges every escalation and signs the report. Anode never certifies an asset as safe."],
  ["Which standard does it grade against?", "ISO 4628-3, the European rust scale Ri 0 to Ri 5, from the measured percent of area rusted. The standard is cited, not reproduced; the cut-offs and their sources are on the methods page."],
  ["Where do my photos and reports go?", "They stay in your browser, on your device. If the Claude explain step is switched on, the photo is sent once to write the explanation and is not stored on a server."],
  ["How accurate is the measurement today?", "Today it runs a transparent colour rule, named on every finding, until the trained model is deployed. It can over-read red-brown paint and staining, which is why the app asks about staining and why every finding is reviewed."],
  ["What can it not see?", "Pit depth, wall loss, cracks and anything under insulation or deposits. When the decision needs those, Anode says so and points to the right measurement."],
  ["What does it cost?", "The app and the engineering tools are free. The only paid service behind it is the AI that writes the explanation, and without it you still get a rule-based draft."],
] as const;

const FACTS = [
  ["capture", "Phone or desktop", "Capture on site, review at your desk. It runs in the browser."],
  ["asset", "Stays on your device", "Assets, photos and reports are stored locally. No account to make."],
  ["report", "Signed, then frozen", "Every PDF carries its fingerprint. Changes mean void and reissue."],
] as const;

export default function Landing() {
  return (
    <>
      <Preloader />

      <main>
        {/* 1. What it is, and the one thing to do. */}
        <HeroStage photo={{ ...PAINT_LOSS, alt: PAINT_LOSS_ALT }}>
          <h1 className="ds-rise m-0 max-w-[620px] text-display text-ink md:text-hero lg:text-[clamp(52px,5.1vw,72px)] lg:leading-[1]" style={{ ["--i" as string]: 0 }}>
            Rust is a measurement, not a guess.
          </h1>
          <p className={`ds-rise m-0 max-w-[520px] ${LEAD} text-muted`} style={{ ["--i" as string]: 1 }}>
            Photograph corroded coated steel. Anode outlines the rust, grades it against ISO 4628-3 and drafts the report. A qualified inspector signs it.
          </p>
          <div className="ds-rise flex flex-wrap justify-center gap-3 lg:justify-start" style={{ ["--i" as string]: 2 }}>
            <WinLink href="/capture" label="Start an inspection" win="One photo to a grade" />
            <Link
              href="/assets"
              className="ds-press inline-flex h-12 items-center gap-2 rounded-md border-[1.5px] border-line-strong px-[22px] text-card font-medium whitespace-nowrap text-ink no-underline hover:border-ink"
            >
              Try the samples
            </Link>
          </div>
        </HeroStage>

        {/* 2. How it works, in the order it runs. */}
        <section id="how" aria-labelledby="how-title" className={`${SECTION} flex scroll-mt-20 flex-col gap-12 md:gap-16`}>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <Reveal as="h2" id="how-title" className={`${H2} max-w-[700px]`}>
              From photo to signed report, in six steps.
            </Reveal>
            <Reveal as="p" index={1} className={`m-0 max-w-[400px] ${LEAD} text-muted`}>
              The AI is split so each part can be checked on its own. Rules grade; people sign.
            </Reveal>
          </div>
          <Reveal>
            <WorkflowLoop photo={{ ...PAINT_LOSS, alt: "The same rusted plate, shown at each step of an inspection" }} />
          </Reveal>
        </section>

        {/* 3. Where it stops and hands over. */}
        <section aria-labelledby="esc-title" className={`${SECTION} grid gap-12 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-16`}>
          <Reveal className="flex flex-col gap-6 md:sticky md:top-28 md:self-start">
            <figure className="m-0 flex flex-col gap-3">
              <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-panel">
                {/* eslint-disable-next-line @next/next/no-img-element -- fixed editorial photo */}
                <img src="/photos/standpipe.jpg" alt="A heavily rusted bare steel standpipe against a stone wall, among ferns" loading="lazy" className="ds-lift-img absolute inset-0 size-full object-cover" />
              </div>
              <figcaption className="text-small text-muted">Bare, pitted pipe: a photo can show it, only a gauge can size it.</figcaption>
            </figure>
          </Reveal>
          <div className="flex flex-col gap-8">
            <Reveal className="flex flex-col gap-6">
              <h2 id="esc-title" className={H2}>It escalates instead of guessing.</h2>
              <p className={`m-0 ${LEAD} text-muted`}>
                Anode never certifies an asset as safe. When the photo cannot carry the decision, the finding goes to a person, and the report records who acknowledged it.
              </p>
            </Reveal>
            <Reveal index={1}>
              <Accordion items={ESCALATES.map(([t, b], i) => ({ title: t, body: b, open: i === 0 }))} />
            </Reveal>
          </div>
        </section>

        {/* 4. Where it is used. */}
        <section aria-labelledby="field-title" className="py-24 md:py-32">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-12 px-4 md:px-12">
            <Reveal as="h2" id="field-title" className={`${H2} max-w-[720px]`}>Made for the site walk, not the lab.</Reveal>
            <Reveal as="figure" className="m-0 flex flex-col gap-3">
              <div className="relative aspect-[16/9] overflow-hidden rounded-md bg-panel md:aspect-[960/443]">
                {/* eslint-disable-next-line @next/next/no-img-element -- fixed editorial photo */}
                <img src="/photos/roller-shutter.jpg" alt="A rusting blue roller shutter on a coastal building, with two yellow rules standing in front of it for scale" loading="lazy" className="ds-lift-img absolute inset-0 size-full object-cover" />
              </div>
              <figcaption className="text-small text-muted">A coastal roller shutter with two rules in frame: the scale reference Anode asks for.</figcaption>
            </Reveal>
            <ul className="m-0 grid list-none gap-8 p-0 md:grid-cols-3">
              {FACTS.map(([icon, t, b], i) => (
                <Reveal as="li" key={t} index={i} className="flex flex-col gap-3">
                  <span className="flex size-10 items-center justify-center rounded-md border border-line text-ink">
                    <Icon name={icon} size={20} />
                  </span>
                  <h3 className="m-0 text-title text-ink">{t}</h3>
                  <p className="m-0 text-card text-muted">{b}</p>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>

        {/* 5. The free tools around it. */}
        <section aria-labelledby="tools-title" className={`${SECTION} flex flex-col gap-12`}>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <Reveal as="h2" id="tools-title" className={`${H2} max-w-[680px]`}>Built for the people who sign.</Reveal>
            <Reveal as="p" index={1} className={`m-0 max-w-[440px] ${LEAD} text-muted`}>Free engineering tools, and every threshold the app uses in the open.</Reveal>
          </div>
          <ul className="m-0 grid list-none gap-px overflow-hidden rounded-md border border-line bg-line p-0 md:grid-cols-2">
            {TOOL_GROUPS.flatMap((g) => g.items).map((t, i) => (
              <Reveal as="li" key={t.href} index={i % 2} className="bg-surface">
                <Link href={t.href} className="group flex h-full items-start gap-4 p-6 text-ink no-underline transition-colors duration-300 hover:bg-panel md:p-8">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-line transition-colors group-hover:border-line-strong">
                    <Icon name={t.icon} size={20} />
                  </span>
                  <span className="flex flex-1 flex-col gap-2">
                    <span className="flex items-center justify-between gap-4 text-title">
                      {t.label}
                      <Icon name="arrow" size={18} className="text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-ink" />
                    </span>
                    <span className="text-card text-muted">{t.hint}</span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </section>

        {/* 6. What people ask, folded away. */}
        <section aria-labelledby="faq-title" className={`${SECTION} grid gap-12 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-16`}>
          <Reveal as="h2" id="faq-title" className={`${H2} md:sticky md:top-28 md:self-start`}>Questions inspectors ask.</Reveal>
          <Reveal index={1}>
            <Accordion items={FAQ.map(([t, b]) => ({ title: t, body: b }))} />
          </Reveal>
        </section>

        {/* 7. Do it. */}
        <section className="mx-auto flex max-w-[960px] flex-col items-center gap-8 px-4 py-24 text-center md:py-32">
          <h2 className={H2}>Grade your first photo in a minute.</h2>
          <p className={`m-0 max-w-[560px] ${LEAD} text-muted`}>Free, in the browser, and everything stays on your device. Pit depth and wall loss still need a gauge: Anode will tell you when.</p>
          <WinLink href="/capture" label="Start an inspection" win="One photo to a grade" />
        </section>
      </main>
    </>
  );
}
