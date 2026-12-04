// Corrosion rate and remaining life from wall-thickness readings, by the method API 570 and
// API 510 use: long-term and short-term rates, the higher governs, remaining life is the
// corrosion allowance left over that rate. Phase 2 of Anode puts this on every inspection point.

export interface ThicknessReading {
  /** ISO date, yyyy-mm-dd. */
  date: string;
  /** Measured wall thickness, mm. */
  mm: number;
}

export interface RemainingLifeInput {
  initial: ThicknessReading;
  /** Optional reading between the initial and the latest, for the short-term rate. */
  previous?: ThicknessReading | null;
  latest: ThicknessReading;
  /** Minimum required thickness (pressure design plus structural minimum), mm. */
  requiredMm: number;
  /** Longest interval the owner allows between inspections, years. */
  maxIntervalYears: number;
}

export type Verdict = "below_minimum" | "no_measurable_loss" | "ok";

export interface RemainingLifeResult {
  longTermMmPerYear: number;
  shortTermMmPerYear: number | null;
  governingMmPerYear: number;
  governing: "long_term" | "short_term";
  /** Thickness above the minimum, mm. */
  allowanceMm: number;
  remainingLifeYears: number | null;
  nextInspectionYears: number;
  nextInspectionDate: string;
  verdict: Verdict;
}

const DAY = 86_400_000;
export const MM_PER_YEAR_TO_MPY = 1 / 0.0254;

export function yearsBetween(a: string, b: string): number {
  const t0 = Date.parse(`${a}T00:00:00Z`);
  const t1 = Date.parse(`${b}T00:00:00Z`);
  if (!Number.isFinite(t0) || !Number.isFinite(t1)) throw new RangeError("Enter valid dates.");
  return (t1 - t0) / DAY / 365.25;
}

function addYears(date: string, years: number): string {
  const t = Date.parse(`${date}T00:00:00Z`) + years * 365.25 * DAY;
  return new Date(t).toISOString().slice(0, 10);
}

export class InputError extends Error {}

export function remainingLife(input: RemainingLifeInput): RemainingLifeResult {
  const { initial, previous, latest, requiredMm, maxIntervalYears } = input;
  for (const r of [initial, previous, latest]) {
    if (r && !(r.mm > 0)) throw new InputError("Thickness readings must be greater than zero.");
  }
  if (!(requiredMm > 0)) throw new InputError("Enter the minimum required thickness.");
  if (!(maxIntervalYears > 0)) throw new InputError("Enter the longest allowed interval.");
  const span = yearsBetween(initial.date, latest.date);
  if (span <= 0) throw new InputError("The latest reading must be after the initial reading.");

  const longTerm = Math.max(0, (initial.mm - latest.mm) / span);
  let shortTerm: number | null = null;
  if (previous) {
    const s = yearsBetween(previous.date, latest.date);
    if (s <= 0) throw new InputError("The latest reading must be after the previous reading.");
    if (yearsBetween(initial.date, previous.date) < 0) throw new InputError("The previous reading must be after the initial reading.");
    shortTerm = Math.max(0, (previous.mm - latest.mm) / s);
  }
  const governing = shortTerm !== null && shortTerm > longTerm ? "short_term" : "long_term";
  const rate = governing === "short_term" ? shortTerm! : longTerm;
  const allowance = latest.mm - requiredMm;

  let verdict: Verdict = "ok";
  let life: number | null = null;
  let next: number;
  if (allowance <= 0) {
    verdict = "below_minimum";
    life = 0;
    next = 0;
  } else if (rate === 0) {
    verdict = "no_measurable_loss";
    next = maxIntervalYears;
  } else {
    life = allowance / rate;
    next = Math.min(life / 2, maxIntervalYears);
  }
  return {
    longTermMmPerYear: longTerm,
    shortTermMmPerYear: shortTerm,
    governingMmPerYear: rate,
    governing,
    allowanceMm: allowance,
    remainingLifeYears: life,
    nextInspectionYears: next,
    nextInspectionDate: addYears(latest.date, next),
    verdict,
  };
}
