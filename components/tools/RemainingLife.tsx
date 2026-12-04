"use client";

import { useState } from "react";
import { Choice, ErrorLine, Field, Panel, Readout, TextInput } from "@/components/app/ui";
import { InputError, MM_PER_YEAR_TO_MPY, remainingLife, type RemainingLifeResult } from "@/lib/tools/remaining-life";
import { Figure, ToolPage } from "./ToolPage";

type Units = "mm" | "in";
const IN = 25.4;

const VERDICT: Record<RemainingLifeResult["verdict"], { title: string; body: string }> = {
  ok: { title: "Within allowance", body: "Re-inspect by the date below: half the remaining life, capped at your maximum interval." },
  no_measurable_loss: { title: "No measurable loss", body: "The readings show no wall loss. Re-inspect at your maximum interval and check the readings were taken at the same locations." },
  below_minimum: { title: "Below minimum thickness", body: "The latest reading is at or under the required thickness. Stop and refer to a qualified engineer for a fitness-for-service assessment." },
};

export function RemainingLife() {
  const [units, setUnits] = useState<Units>("mm");
  const [v, setV] = useState({
    initialDate: "2012-06-01",
    initial: "12.7",
    previousDate: "2020-06-01",
    previous: "11.6",
    latestDate: "2025-06-01",
    latest: "10.9",
    required: "8.4",
    max: "10",
  });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  const k = units === "in" ? IN : 1;
  const num = (s: string) => (s.trim() === "" ? NaN : Number(s) * k);

  let r: RemainingLifeResult | null = null;
  let error = "";
  try {
    r = remainingLife({
      initial: { date: v.initialDate, mm: num(v.initial) },
      previous: v.previous.trim() && v.previousDate ? { date: v.previousDate, mm: num(v.previous) } : null,
      latest: { date: v.latestDate, mm: num(v.latest) },
      requiredMm: num(v.required),
      maxIntervalYears: Number(v.max),
    });
  } catch (e) {
    error = e instanceof InputError || e instanceof RangeError ? e.message : "Check the inputs.";
  }
  const len = (mm: number) => (units === "in" ? `${(mm / IN).toFixed(3)} in` : `${mm.toFixed(2)} mm`);
  const rate = (mmy: number) => (units === "in" ? `${(mmy * MM_PER_YEAR_TO_MPY).toFixed(1)} mpy` : `${mmy.toFixed(3)} mm/y`);
  const u = units;

  const reading = (label: string, dateKey: keyof typeof v, valKey: keyof typeof v, hint?: string) => (
    <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-3">
      <Field label={`${label} date`} htmlFor={dateKey}>
        <TextInput id={dateKey} type="date" value={v[dateKey]} onChange={set(dateKey)} />
      </Field>
      <Field label={`Thickness, ${u}`} htmlFor={valKey} {...(hint ? { hint } : {})}>
        <TextInput id={valKey} inputMode="decimal" value={v[valKey]} onChange={set(valKey)} />
      </Field>
    </div>
  );

  return (
    <ToolPage
      title="Corrosion rate and remaining life"
      lead="From wall-thickness readings at one location: long-term and short-term rates, the remaining life, and when to measure again. The method used for piping and pressure vessels in service."
      inputs={
        <>
          <Choice
            label="Units"
            value={units}
            options={[
              { value: "mm", label: "Millimetres" },
              { value: "in", label: "Inches" },
            ]}
            onChange={(n) => {
              if (n === units) return;
              const f = n === "in" ? 1 / IN : IN;
              const conv = (s: string) => (s.trim() === "" || isNaN(Number(s)) ? s : String(Number((Number(s) * f).toFixed(n === "in" ? 3 : 2))));
              setV({ ...v, initial: conv(v.initial), previous: conv(v.previous), latest: conv(v.latest), required: conv(v.required) });
              setUnits(n);
            }}
          />
          {reading("Initial", "initialDate", "initial", "Nominal or first measured")}
          {reading("Previous", "previousDate", "previous", "Optional")}
          {reading("Latest", "latestDate", "latest")}
          <div className="grid grid-cols-2 gap-3">
            <Field label={`Required minimum, ${u}`} htmlFor="required" hint="Pressure design or structural, whichever is greater">
              <TextInput id="required" inputMode="decimal" value={v.required} onChange={set("required")} />
            </Field>
            <Field label="Max interval, years" htmlFor="max" hint="Set by your code or the owner">
              <TextInput id="max" inputMode="decimal" value={v.max} onChange={set("max")} />
            </Field>
          </div>
        </>
      }
      result={
        <Panel grain className="flex flex-col gap-8 p-5 md:p-8">
          {r ? (
            <>
              <div className="flex flex-col gap-3">
                <span className={`inline-flex w-fit items-center gap-2 font-mono text-label uppercase ${r.verdict === "below_minimum" ? "text-danger-text" : "text-ink"}`}>
                  <span aria-hidden="true" className="size-2 rounded-full" style={{ background: r.verdict === "below_minimum" ? "var(--sev-4)" : r.verdict === "ok" && r.remainingLifeYears !== null && r.remainingLifeYears < 4 ? "var(--sev-3)" : "var(--sev-1)" }} />
                  {VERDICT[r.verdict].title}
                </span>
                <Figure label="Remaining life" value={r.remainingLifeYears === null ? "No loss" : r.remainingLifeYears.toFixed(1)} {...(r.remainingLifeYears === null ? {} : { unit: "years" })} />
              </div>
              <LifeBar initial={num(v.initial)} latest={num(v.latest)} required={num(v.required)} />
              <dl className="m-0 grid grid-cols-2 gap-6">
                <Readout label="Long-term rate" value={rate(r.longTermMmPerYear)} />
                <Readout label="Short-term rate" value={r.shortTermMmPerYear === null ? "None" : rate(r.shortTermMmPerYear)} />
                <Readout label="Corrosion allowance left" value={len(Math.max(0, r.allowanceMm))} />
                <Readout label="Next inspection" value={r.nextInspectionDate} />
              </dl>
              <p className="m-0 text-[18px] leading-[28px] text-muted">
                {r.verdict === "ok" && <>The {r.governing === "short_term" ? "short-term" : "long-term"} rate governs because it is higher. </>}
                {VERDICT[r.verdict].body}
              </p>
            </>
          ) : (
            <ErrorLine>{error}</ErrorLine>
          )}
        </Panel>
      }
      method={
        <>
          <p className="m-0">
            <strong>Long-term rate</strong> = (initial − latest) ÷ years between them. <strong>Short-term rate</strong> = (previous − latest) ÷ years between them. The <strong>higher rate governs</strong>, so a recent speed-up is never averaged away.
          </p>
          <p className="m-0">
            <strong>Remaining life</strong> = (latest − required minimum) ÷ governing rate. The <strong>next inspection</strong> is at half the remaining life or your maximum interval, whichever comes first. This follows the method in API 570 and API 510; check your own code and jurisdiction for the intervals that apply.
          </p>
          <p className="m-0">Readings must come from the same location (a condition monitoring point). Local pitting needs its own assessment: one ultrasonic spot reading can miss it.</p>
        </>
      }
    />
  );
}

/** The corrosion allowance as a bar: used so far, and what is left above the minimum. */
function LifeBar({ initial, latest, required }: { initial: number; latest: number; required: number }) {
  const total = initial - required;
  const used = total <= 0 ? 1 : Math.min(1, Math.max(0, (initial - latest) / total));
  return (
    <div className="flex flex-col gap-2">
      <div className="relative h-3 overflow-hidden rounded-sm bg-panel" role="img" aria-label={`${Math.round(used * 100)}% of the corrosion allowance used`}>
        <span
          className="absolute inset-y-0 left-0 rounded-sm transition-[width,background-color] duration-500 ease-out"
          style={{ width: `${used * 100}%`, background: used >= 1 ? "var(--sev-4)" : used > 0.75 ? "var(--sev-3)" : "var(--cobalt)" }}
        />
      </div>
      <div className="flex justify-between font-mono text-[12px] text-muted">
        <span>{Math.round(used * 100)}% of allowance used</span>
        <span>{Math.max(0, Math.round((1 - used) * 100))}% left</span>
      </div>
    </div>
  );
}
