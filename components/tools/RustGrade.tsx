"use client";

import { useState } from "react";
import { Choice, Panel } from "@/components/app/ui";
import { SEVERITY, SeverityGauge, SeverityMarker } from "@/components/ds";
import { gradeMeasurement, RI_SEVERITY, RI_UPPER_BOUND_PERCENT, CONFIDENCE_THRESHOLDS } from "@/lib/grading";
import type { DefectType } from "@/lib/grading";
import { DEFECT } from "@/lib/labels";
import { Figure, ToolPage } from "./ToolPage";

// The slider is logarithmic: most decisions happen between 0.05% and 8%.
const MIN = 0.01;
const MAX = 50;
const toPct = (t: number) => (t <= 0 ? 0 : MIN * Math.pow(MAX / MIN, t));
const toT = (p: number) => (p <= 0 ? 0 : Math.log(p / MIN) / Math.log(MAX / MIN));

const CONF = [
  { value: "0.92", label: `High (≥ ${CONFIDENCE_THRESHOLDS.high})` },
  { value: "0.72", label: `Medium (≥ ${CONFIDENCE_THRESHOLDS.medium})` },
  { value: "0.4", label: `Low (< ${CONFIDENCE_THRESHOLDS.medium})` },
] as const;

const fmt = (p: number) => (p === 0 ? "0" : p < 0.1 ? p.toFixed(3) : p < 10 ? p.toFixed(2) : p.toFixed(1));

export function RustGrade() {
  const [t, setT] = useState(toT(0.8));
  const [conf, setConf] = useState<(typeof CONF)[number]["value"]>("0.92");
  const [defect, setDefect] = useState<DefectType>("rusting");
  const pct = Math.min(toPct(t), 100);
  const g = gradeMeasurement({ percentAreaRusted: pct, modelConfidence: Number(conf), defectType: defect });
  let lower = 0;

  return (
    <ToolPage
      title="Rust grade explorer"
      lead="Move the rusted area and watch the grade, the severity and the escalations change. These are the exact rules every finding in Anode is graded by."
      inputs={
        <>
          <div className="flex flex-col gap-4">
            <label htmlFor="pct" className="font-mono text-label text-muted uppercase">
              Area rusted
            </label>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[44px] leading-[44px] font-medium tracking-[-0.04em] text-ink tabular-nums">{fmt(pct)}</span>
              <span className="font-mono text-[18px] text-muted">%</span>
            </div>
            <input
              id="pct"
              type="range"
              min={0}
              max={1}
              step={0.001}
              value={t}
              onChange={(e) => setT(Number(e.target.value))}
              aria-valuetext={`${fmt(pct)} percent`}
              className="w-full accent-cobalt"
            />
            <div className="flex justify-between font-mono text-[12px] text-muted" aria-hidden="true">
              <span>0.01%</span>
              <span>0.5%</span>
              <span>8%</span>
              <span>50%</span>
            </div>
          </div>
          <Choice label="Model confidence" value={conf} options={CONF} onChange={setConf} />
          <Choice
            label="Defect type"
            value={defect}
            options={(Object.keys(DEFECT) as DefectType[]).map((k) => ({ value: k, label: DEFECT[k] }))}
            onChange={setDefect}
          />
        </>
      }
      result={
        <Panel grain className="ds-live flex flex-col gap-8 p-5 md:p-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <Figure label="ISO 4628-3" value={`Ri ${g.gradeValue}`} />
            <SeverityGauge severity={g.severity} confidence={g.confidence} animate={false} />
          </div>
          <SeverityMarker key={g.severity} severity={g.severity} />
          <p className="m-0 text-[18px] leading-[28px] text-ink">
            {SEVERITY[g.severity].action}.{" "}
            <span className="text-muted">
              {g.severityRaisedReason ??
                (g.severity !== RI_SEVERITY[g.gradeValue]
                  ? `${DEFECT[defect]} sets a floor of ${g.rulesSeverity}, above what Ri ${g.gradeValue} alone gives.`
                  : `Ri ${g.gradeValue} maps to ${g.severity}.`)}
            </span>
          </p>
          <table className="w-full border-collapse font-mono text-[13px]">
            <caption className="sr-only">Rust grade bands</caption>
            <thead>
              <tr className="text-left text-muted">
                <th className="py-2 font-normal">Grade</th>
                <th className="py-2 font-normal">Area rusted</th>
                <th className="py-2 text-right font-normal">Severity</th>
              </tr>
            </thead>
            <tbody>
              {RI_UPPER_BOUND_PERCENT.map((b) => {
                const from = lower;
                lower = b.upTo;
                const on = b.ri === g.gradeValue;
                return (
                  <tr key={b.ri} aria-current={on ? "true" : undefined} className={`border-t border-line transition-colors duration-300 ${on ? "bg-panel text-ink" : "text-muted"}`}>
                    <td className="py-2 pl-2">
                      <span className={on ? "font-bold" : ""}>Ri {b.ri}</span>
                    </td>
                    <td className="py-2">{b.ri === 0 ? "0%" : b.ri === 5 ? `> ${from}%` : `> ${from}% to ${b.upTo}%`}</td>
                    <td className="py-2 pr-2 text-right">{RI_SEVERITY[b.ri]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      }
      method={
        <>
          <p className="m-0">
            ISO 4628-3 publishes a typical rusted area for each grade. Anode grades a measurement at the <strong>lowest grade whose published area is at or above it</strong>, so it rounds up and never under-grades.
          </p>
          <p className="m-0">
            Defect types set a floor: <strong>pitting is at least S3</strong>, because area says nothing about depth, and <strong>suspected cracking is always S4</strong>. When the model is not confident, the severity is <strong>raised one step</strong>, never lowered, so a low-confidence reading can never come out cosmetic.
          </p>
          <p className="m-0">The standard itself is not reproduced here; buy it from ISO or your national body to compare against its pictorial references.</p>
        </>
      }
    />
  );
}
