import { describe, expect, it } from "vitest";
import { galvanicCheck, METALS } from "./galvanic";
import { InputError, MM_PER_YEAR_TO_MPY, remainingLife, yearsBetween } from "./remaining-life";

describe("remaining life (API 570 method)", () => {
  const base = {
    initial: { date: "2014-06-01", mm: 9.5 },
    latest: { date: "2024-06-01", mm: 8.0 },
    requiredMm: 5.0,
    maxIntervalYears: 10,
  };
  it("long-term rate, remaining life and half-life interval", () => {
    const r = remainingLife(base);
    expect(r.longTermMmPerYear).toBeCloseTo(0.15, 3);
    expect(r.remainingLifeYears).toBeCloseTo(20, 1);
    expect(r.nextInspectionYears).toBe(10); // half of 20 = 10, at the cap
    expect(r.verdict).toBe("ok");
  });
  it("the short-term rate governs when it is higher", () => {
    const r = remainingLife({ ...base, previous: { date: "2020-06-01", mm: 9.0 } });
    expect(r.shortTermMmPerYear).toBeCloseTo(0.25, 2);
    expect(r.governing).toBe("short_term");
    expect(r.remainingLifeYears).toBeCloseTo(12, 0);
    expect(r.nextInspectionYears).toBeCloseTo(6, 0);
  });
  it("below the minimum is flagged now; no loss keeps the maximum interval", () => {
    expect(remainingLife({ ...base, requiredMm: 8.2 }).verdict).toBe("below_minimum");
    const flat = remainingLife({ ...base, latest: { date: "2024-06-01", mm: 9.6 } });
    expect(flat.verdict).toBe("no_measurable_loss");
    expect(flat.nextInspectionYears).toBe(10);
    expect(flat.governingMmPerYear).toBe(0);
  });
  it("rejects impossible inputs", () => {
    expect(() => remainingLife({ ...base, latest: { date: "2010-01-01", mm: 8 } })).toThrow(InputError);
    expect(() => remainingLife({ ...base, requiredMm: 0 })).toThrow(InputError);
    expect(() => remainingLife({ ...base, previous: { date: "2025-01-01", mm: 8.5 } })).toThrow(InputError);
    expect(() => remainingLife({ ...base, latest: { date: "2024-06-01", mm: -1 } })).toThrow(InputError);
    expect(() => yearsBetween("x", "2020-01-01")).toThrow(RangeError);
  });
  it("unit conversion: 1 mm/y is 39.37 mpy", () => {
    expect(MM_PER_YEAR_TO_MPY).toBeCloseTo(39.37, 2);
  });
});

describe("galvanic check", () => {
  it("steel against copper: steel is the anode", () => {
    const r = galvanicCheck("copper", "carbon_steel", "similar");
    expect(r.anode.key).toBe("carbon_steel");
    expect(r.deltaVolts).toBeCloseTo(0.28, 2);
    expect(r.risk).toBe("high");
  });
  it("area ratio moves the risk one step", () => {
    expect(galvanicCheck("carbon_steel", "cuni_90_10", "similar").risk).toBe("high");
    expect(galvanicCheck("brass", "copper", "similar").risk).toBe("negligible");
    expect(galvanicCheck("carbon_steel", "ss304_active", "similar").risk).toBe("low");
    expect(galvanicCheck("carbon_steel", "ss304_active", "small_anode").risk).toBe("moderate");
    expect(galvanicCheck("carbon_steel", "ni_resist", "large_anode").risk).toBe("negligible");
  });
  it("the series is ordered and keys are unique", () => {
    const v = METALS.map((m) => m.volts);
    expect([...v].sort((a, b) => a - b)).toEqual(v);
    expect(new Set(METALS.map((m) => m.key)).size).toBe(METALS.length);
    expect(() => galvanicCheck("unobtainium", "zinc", "similar")).toThrow(RangeError);
  });
});
