"use client";

import { useState } from "react";
import { Choice, Field, Panel, Readout, Select } from "@/components/app/ui";
import { galvanicCheck, METALS, type AreaRatio, type Risk } from "@/lib/tools/galvanic";
import { Figure, ToolPage } from "./ToolPage";

const RISK: Record<Risk, { label: string; fill: string }> = {
  negligible: { label: "Negligible", fill: "var(--sev-1)" },
  low: { label: "Low", fill: "var(--sev-2)" },
  moderate: { label: "Moderate", fill: "var(--sev-3)" },
  high: { label: "High", fill: "var(--sev-4)" },
};

const LO = -1.7;
const HI = 0.35;
const x = (v: number) => ((v - LO) / (HI - LO)) * 100;

export function Galvanic() {
  const [a, setA] = useState("carbon_steel");
  const [b, setB] = useState("ss316_passive");
  const [area, setArea] = useState<AreaRatio>("similar");
  const r = galvanicCheck(a, b, area);

  return (
    <ToolPage
      title="Galvanic couple check"
      lead="Two metals in electrical contact in seawater: which one corrodes, by how much the potentials differ, and whether the area ratio makes it worse."
      inputs={
        <>
          <Field label="First metal" htmlFor="metal-a">
            <Select id="metal-a" value={a} onChange={(e) => setA(e.target.value)}>
              {METALS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Second metal" htmlFor="metal-b">
            <Select id="metal-b" value={b} onChange={(e) => setB(e.target.value)}>
              {METALS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.name}
                </option>
              ))}
            </Select>
          </Field>
          <Choice
            label="Exposed area of the more active metal"
            value={area}
            options={[
              { value: "small_anode", label: "Smaller" },
              { value: "similar", label: "Similar" },
              { value: "large_anode", label: "Larger" },
            ]}
            onChange={setArea}
          />
        </>
      }
      result={
        <Panel grain className="flex flex-col gap-8 p-5 md:p-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <Figure label="Potential difference" value={r.deltaVolts.toFixed(2)} unit="V" />
            <span className="inline-flex items-center gap-3 font-mono text-label text-ink uppercase">
              <span aria-hidden="true" className="h-6 w-[8px] rounded-sm transition-colors duration-300" style={{ background: RISK[r.risk].fill }} />
              {RISK[r.risk].label} risk
            </span>
          </div>

          {/* The series as a scale: every metal a tick, the couple's span drawn between its two ends. */}
          <div className="flex flex-col gap-3" role="img" aria-label={`Galvanic series: ${r.anode.name} at ${r.anode.volts} V, ${r.cathode.name} at ${r.cathode.volts} V`}>
            <div className="relative h-16">
              <span className="absolute top-8 right-0 left-0 h-px bg-line-strong" />
              {METALS.map((m) => (
                <span key={m.key} className="absolute top-[26px] h-3 w-px bg-line-strong" style={{ left: `${x(m.volts)}%` }} />
              ))}
              <span
                className="absolute top-[30px] h-[5px] rounded-sm bg-cobalt transition-[left,width] duration-500 ease-out"
                style={{ left: `${x(r.anode.volts)}%`, width: `${x(r.cathode.volts) - x(r.anode.volts)}%` }}
              />
              {[r.anode, r.cathode].map((m, i) => (
                <span
                  key={i}
                  className="absolute top-0 flex -translate-x-1/2 flex-col items-center gap-1 transition-[left] duration-500 ease-out"
                  style={{ left: `${x(m.volts)}%` }}
                >
                  <span className="font-mono text-[11px] tracking-[0.08em] text-ink uppercase">{i === 0 ? "Anode" : "Cathode"}</span>
                  <span className="mt-[6px] size-3 rounded-full border-2 border-ink bg-surface" />
                </span>
              ))}
            </div>
            <div className="flex justify-between font-mono text-[12px] text-muted">
              <span>Active, corrodes</span>
              <span>Noble, protected</span>
            </div>
          </div>

          <dl className="m-0 grid grid-cols-2 gap-6">
            <Readout label="Corrodes" value={<span className="text-[18px] leading-[24px]">{r.anode.name}</span>} />
            <Readout label="Protected" value={<span className="text-[18px] leading-[24px]">{r.cathode.name}</span>} />
          </dl>
          <ul className="m-0 flex list-none flex-col gap-3 p-0 text-[18px] leading-[28px] text-muted">
            {r.reasons.map((t) => (
              <li key={t} className="border-l-2 border-line-strong pl-4">
                {t}
              </li>
            ))}
          </ul>
        </Panel>
      }
      method={
        <>
          <p className="m-0">
            Potentials are approximate mid-range values from the widely published <strong>galvanic series in flowing seawater</strong> (about 10 to 27 °C, against a saturated calomel electrode). Real values span ranges and move with temperature, flow and aeration.
          </p>
          <p className="m-0">
            Risk starts from the potential difference: under <strong>0.05 V negligible</strong>, under 0.15 V low, under 0.25 V moderate, above that high. A <strong>small anode raises it one step</strong> and a large anode lowers it one step, because the corrosion current concentrates on whatever anode area is exposed.
          </p>
          <p className="m-0">This is a screen. Fresh water, soil and atmosphere give different series; check with your materials engineer before choosing a joint.</p>
        </>
      }
    />
  );
}
