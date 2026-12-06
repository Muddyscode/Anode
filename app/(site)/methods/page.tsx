import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LEAD, SeverityTag } from "@/components/app/ui";
import { Reveal } from "@/components/landing/Reveal";
import { Accordion } from "@/components/site/Accordion";
import { CONFIDENCE_THRESHOLDS, DEFECT_SEVERITY_FLOOR, GRADEABLE_MATERIALS, GRADING_RULES_VERSION, RI_SEVERITY, RI_UPPER_BOUND_PERCENT, STANDARD } from "@/lib/grading";
import { DEFECT, ESCALATION, MATERIAL } from "@/lib/labels";
import { CHECK_LIMITS } from "@/lib/vision/check";
import { BASELINE } from "@/lib/vision/measure";
import truth from "@/lib/vision/fixtures/truth.json";
import samples from "@/lib/vision/samples.json";

export const metadata: Metadata = {
  title: "Methods and limits",
  description: "How Anode measures, grades and explains corrosion, the exact rules it uses, and what it cannot do.",
};

const REPO = "https://github.com/Muddyscode/Anode/blob/main";

const PIPELINE = [
  ["Check", "Focus, light and glare, in the browser. A bad photo is refused with the reason, not graded."],
  ["Measure", "A vision model outlines the rust and returns percent of area rusted and a confidence."],
  ["Grade", "Pure, tested rules: percent to Ri, Ri to severity, floors and the low-confidence step-up."],
  ["Explain", "Claude ranks up to three likely mechanisms and picks next steps from a fixed library."],
  ["Review", "A named inspector accepts, edits or rejects. Edits and rejections need a reason."],
  ["Sign", "The signed PDF is hashed (SHA-256) and locked. Changing it means voiding and reissuing."],
] as const;

const SECTIONS = [
  ["pipeline", "Pipeline"],
  ["checks", "1. Photo checks"],
  ["model", "2. Measurement"],
  ["grading", "3. Grading rules"],
  ["ai", "4. What the AI may do"],
  ["escalation", "5. Escalation"],
  ["records", "6. Review and records"],
  ["limits", "Limits"],
] as const;

const S = samples as Record<string, { percentAreaRusted: number; gradeValue: number }>;
const T = truth as Record<string, number>;

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Reveal as="section" aria-labelledby={id} className="flex scroll-mt-28 flex-col gap-6 border-t border-line pt-10">
      <h2 id={id} className="m-0 text-headline text-ink">
        {title}
      </h2>
      {children}
    </Reveal>
  );
}

const P = ({ children }: { children: ReactNode }) => <p className={`m-0 max-w-[720px] ${LEAD} text-muted [&_strong]:font-medium [&_strong]:text-ink`}>{children}</p>;
const TH = "py-3 pr-4 text-left font-mono text-label font-normal text-muted uppercase";
const TD = "border-t border-line py-3 pr-4 align-top";

export default function Methods() {
  let lower = 0;
  return (
    <main className="mx-auto flex max-w-[1240px] flex-col gap-16 px-4 pt-12 pb-32 md:px-12 md:pt-20">
      <div className="ds-enter flex max-w-[820px] flex-col gap-5">
        <h1 className="m-0 text-display text-ink md:text-hero">Methods and limits.</h1>
        <p className={`m-0 ${LEAD} text-muted`}>
          Everything Anode does to a photo, with the numbers it uses. The constants on this page are imported from the same code that grades findings, so this page cannot drift from the app.
        </p>
        <p className="m-0 font-mono text-readout text-muted">
          Rules {GRADING_RULES_VERSION} / {STANDARD.code}:{STANDARD.edition} / {BASELINE.modelName} {BASELINE.modelVersion}
        </p>
      </div>

      <div className="grid gap-12 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="On this page" className="hidden lg:block">
          <ol className="sticky top-28 m-0 flex list-none flex-col gap-3 p-0">
            {SECTIONS.map(([id, t]) => (
              <li key={id}>
                <a href={`#${id}`} className="ds-underline relative text-body text-muted no-underline hover:text-ink">
                  {t}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="flex min-w-0 flex-col gap-20">
          <Section id="pipeline" title="Pipeline">
            <ol className="m-0 grid list-none gap-px overflow-hidden rounded-md border border-line bg-line p-0 sm:grid-cols-2 xl:grid-cols-3">
              {PIPELINE.map(([t, b]) => (
                <li key={t} className="flex flex-col gap-3 bg-surface p-6">
                  <h3 className="m-0 text-title text-ink">{t}</h3>
                  <p className="m-0 text-card text-muted">{b}</p>
                </li>
              ))}
            </ol>
            <P>
              The split is deliberate. <strong>The grade never comes from a language model</strong>: measurement is a number, grading is code you can read, and the explanation is text that cannot change either.
            </P>
          </Section>

          <Section id="checks" title="Photo checks">
            <P>Run on the device before anything is measured. A photo that fails is refused with a retake tip.</P>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Photo checks">
              <table className="w-full min-w-[520px] border-collapse text-body text-ink">
                <thead>
                  <tr>
                    <th className={TH}>Check</th>
                    <th className={TH}>Metric</th>
                    <th className={TH}>Pass</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td className={TD}>Focus</td><td className={TD}>Variance of the Laplacian, grey 0 to 255</td><td className={`${TD} font-mono`}>≥ {CHECK_LIMITS.focusMin}</td></tr>
                  <tr><td className={TD}>Lighting</td><td className={TD}>Mean brightness, 0 to 255</td><td className={`${TD} font-mono`}>{CHECK_LIMITS.brightnessMin} to {CHECK_LIMITS.brightnessMax}</td></tr>
                  <tr><td className={TD}>Glare</td><td className={TD}>Share of near-white, unsaturated pixels</td><td className={`${TD} font-mono`}>≤ {CHECK_LIMITS.glareMax * 100}%</td></tr>
                  <tr><td className={TD}>Scale</td><td className={TD}>Ruler or tape in frame, declared by the inspector</td><td className={`${TD} font-mono`}>Required</td></tr>
                </tbody>
              </table>
            </div>
          </Section>

          <Section id="model" title="Measurement">
            <P>
              Today the app runs <strong>{BASELINE.modelName} {BASELINE.modelVersion}</strong>, a transparent colour baseline: it scores each pixel for rust colour on painted steel (red-dominant, orange to brown hue, saturated), cleans the mask with morphological opening and closing, and traces the outline. It is a stand-in for a trained segmentation model, which replaces it behind the same contract.
            </P>
            <Accordion
              items={[
                {
                  title: "Checked against labelled samples",
                  body: (
                    <div className="flex flex-col gap-6">
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Baseline against samples">
              <table className="w-full min-w-[520px] border-collapse text-body text-ink">
                <caption className="sr-only">Baseline against labelled samples</caption>
                <thead>
                  <tr>
                    <th className={TH}>Sample</th>
                    <th className={TH}>Labelled</th>
                    <th className={TH}>Measured</th>
                    <th className={TH}>Grade</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {Object.entries(T).map(([k, v]) => (
                    <tr key={k}>
                      <td className={TD}>{k.replace("sample-", "")}</td>
                      <td className={TD}>{v.toFixed(2)}%</td>
                      <td className={TD}>{S[k]!.percentAreaRusted.toFixed(2)}%</td>
                      <td className={TD}>Ri {S[k]!.gradeValue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="m-0">
              Be clear about what that table is: <strong>three synthetic samples, checked in CI</strong> (within 1.5 points and the same Ri). It proves the code is wired correctly. It is not field validation. Real photos with mill scale, red primer, staining or shadows will fool a colour rule, which is why low confidence escalates and every finding is reviewed by a person.
            </p>
                    </div>
                  ),
                },
                {
                  title: "On real photos",
                  body: (
                    <div className="flex flex-col gap-4">
                      <p className="m-0">
                        On the torn-paint plate in the landing hero it measures <strong className="font-medium text-ink">{S["paint-loss"]!.percentAreaRusted.toFixed(2)}%</strong> (Ri {S["paint-loss"]!.gradeValue}) and the outline follows the paint edge. On a site photo of a rusting roller shutter it misses the dull brown rust and picks up wet ground, and on a pipe against sandstone it takes the stone for rust. That is the honest state of a colour rule, and the reason it is named on every finding.
                      </p>
                    </div>
                  ),
                },
              ]}
            />
          </Section>

          <Section id="grading" title="Grading rules">
            <P>
              ISO 4628-3 gives a typical rusted area per grade. A measurement gets the <strong>lowest grade whose published area is at or above it</strong>, so Anode rounds up and never under-grades. The standard is cited, not reproduced.
            </P>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Grade bands">
              <table className="w-full min-w-[520px] border-collapse text-body text-ink">
                <caption className="sr-only">Percent of area rusted to Ri and severity</caption>
                <thead>
                  <tr>
                    <th className={TH}>Grade</th>
                    <th className={TH}>Area rusted</th>
                    <th className={TH}>Severity</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {RI_UPPER_BOUND_PERCENT.map((b) => {
                    const from = lower;
                    lower = b.upTo;
                    return (
                      <tr key={b.ri}>
                        <td className={TD}>Ri {b.ri}</td>
                        <td className={TD}>{b.ri === 0 ? "0%" : b.ri === 5 ? `> ${from}%` : `> ${from}% to ${b.upTo}%`}</td>
                        <td className={TD}>
                          <SeverityTag severity={RI_SEVERITY[b.ri]!} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Accordion
              items={[
                {
                  title: "Defect floors and confidence",
                  body: (
<div className="grid gap-10 md:grid-cols-2">
              <div className="flex flex-col gap-4">
                <h3 className="m-0 text-title text-ink">Defect floors</h3>
                <table className="w-full border-collapse text-body text-ink">
                  <tbody>
                    {(Object.keys(DEFECT_SEVERITY_FLOOR) as (keyof typeof DEFECT_SEVERITY_FLOOR)[]).map((d) => (
                      <tr key={d}>
                        <td className={TD}>{DEFECT[d]}</td>
                        <td className={`${TD} text-right`}>
                          <SeverityTag severity={DEFECT_SEVERITY_FLOOR[d]} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col gap-4">
                <h3 className="m-0 text-title text-ink">Confidence</h3>
                <table className="w-full border-collapse font-mono text-body text-ink">
                  <tbody>
                    <tr><td className={TD}>High</td><td className={`${TD} text-right`}>score ≥ {CONFIDENCE_THRESHOLDS.high}</td></tr>
                    <tr><td className={TD}>Medium</td><td className={`${TD} text-right`}>score ≥ {CONFIDENCE_THRESHOLDS.medium}</td></tr>
                    <tr><td className={TD}>Low</td><td className={`${TD} text-right`}>raise severity one step</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
                  ),
                },
              ]}
            />
            <P>
              Scope: coated {GRADEABLE_MATERIALS.map((m) => MATERIAL[m as keyof typeof MATERIAL]?.toLowerCase() ?? m).join(", ")}. Anything else is refused before measuring. Try the rules live in the{" "}
              <a href="/tools/rust-grade" className="text-link underline underline-offset-4">rust grade explorer</a>, or read <a href={`${REPO}/lib/grading/rules.ts`} className="text-link underline underline-offset-4">rules.ts</a>.
            </P>
          </Section>

          <Section id="ai" title="What the AI may do">
            <ul className="m-0 flex max-w-[720px] list-none flex-col p-0">
              {[
                ["May", `Claude ranks up to three likely mechanisms, each with the visible evidence and your answers that support it.`],
                ["May", "Choose next steps, only by code, from a fixed recommendation library. Free-text advice is discarded."],
                ["May not", "Set or change the grade, the severity or the confidence. Those fields are not in its output schema."],
                ["May not", "Clear an escalation or sign anything. Only a named person can."],
                ["Fallback", "With no API key, or on any error, plain rules write the explanation instead. The report says which one did."],
              ].map(([k, v], i) => (
                <li key={i} className="flex flex-col gap-1 border-t border-line py-5 first:border-t-0 first:pt-0 sm:flex-row sm:gap-6">
                  <span className="shrink-0 text-lead font-medium text-ink sm:w-24">{k}</span>
                  <span className={`${LEAD} text-muted`}>{v}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section id="escalation" title="Escalation">
            <P>A finding goes to a qualified person, and the report cannot be signed until someone named acknowledges it, when:</P>
            <Accordion className="max-w-[820px]" items={Object.values(ESCALATION).map((e) => ({ title: e.title, body: e.body }))} />
          </Section>

          <Section id="records" title="Review and records">
            <P>
              Every finding stores the model name and version, the rules version and the standard edition that produced it. Every review, acknowledgement, signature and void is an audit event with a name and a time. A signed PDF carries its <strong>SHA-256</strong>; anyone can hash the file and compare. Signed reports are never edited: they are voided with a reason and reissued.
            </P>
          </Section>

          <Section id="limits" title="Limits">
            <ul className={`m-0 flex max-w-[720px] list-disc flex-col gap-3 pl-5 ${LEAD} text-muted`}>
              <li>Screening only. Anode is not a fitness-for-service assessment and never certifies an asset as safe.</li>
              <li>Area is not depth. Pitting, wall loss and remaining strength need thickness readings.</li>
              <li>Cracks are never graded from a photo.</li>
              <li>Insulated, uncoated and non-steel assets are out of scope for grading.</li>
              <li>Data stays in your browser in this version. Clearing site data deletes it.</li>
            </ul>
            <P>
              The full reasoning behind each rule is in the <a href={`${REPO}/docs/decisions.md`} className="text-link underline underline-offset-4">decision log</a>.
            </P>
          </Section>
        </div>
      </div>
    </main>
  );
}
