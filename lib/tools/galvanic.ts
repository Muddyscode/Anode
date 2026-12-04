// A screening check for galvanic corrosion between two metals in seawater.
// Potentials are approximate mid-range values from the widely published galvanic series in
// flowing seawater (about 10 to 27 °C, versus a saturated calomel electrode). Real values
// span ranges and shift with temperature, flow and aeration: this is a screen, not a design.

export interface Metal {
  key: string;
  name: string;
  /** Approximate corrosion potential, volts vs SCE. */
  volts: number;
}

export const METALS: readonly Metal[] = [
  { key: "magnesium", name: "Magnesium", volts: -1.6 },
  { key: "zinc", name: "Zinc (and galvanising)", volts: -1.03 },
  { key: "aluminium", name: "Aluminium alloys", volts: -0.85 },
  { key: "cadmium", name: "Cadmium", volts: -0.7 },
  { key: "carbon_steel", name: "Carbon steel, cast iron", volts: -0.61 },
  { key: "low_alloy_steel", name: "Low-alloy steel", volts: -0.58 },
  { key: "ss304_active", name: "Stainless 304, active (in crevices)", volts: -0.53 },
  { key: "ni_resist", name: "Austenitic cast iron (Ni-Resist)", volts: -0.47 },
  { key: "ss316_active", name: "Stainless 316, active (in crevices)", volts: -0.43 },
  { key: "brass", name: "Brasses", volts: -0.35 },
  { key: "copper", name: "Copper", volts: -0.33 },
  { key: "tin", name: "Tin", volts: -0.31 },
  { key: "cuni_90_10", name: "Copper-nickel 90/10", volts: -0.25 },
  { key: "cuni_70_30", name: "Copper-nickel 70/30", volts: -0.22 },
  { key: "lead", name: "Lead", volts: -0.21 },
  { key: "nickel", name: "Nickel 200", volts: -0.15 },
  { key: "silver", name: "Silver", volts: -0.12 },
  { key: "ss304_passive", name: "Stainless 304, passive", volts: -0.08 },
  { key: "alloy_400", name: "Nickel-copper alloy 400", volts: -0.08 },
  { key: "ss316_passive", name: "Stainless 316, passive", volts: -0.05 },
  { key: "titanium", name: "Titanium", volts: 0.0 },
  { key: "graphite", name: "Graphite", volts: 0.25 },
];

export type AreaRatio = "small_anode" | "similar" | "large_anode";
export type Risk = "negligible" | "low" | "moderate" | "high";
const ORDER: Risk[] = ["negligible", "low", "moderate", "high"];

export interface GalvanicResult {
  anode: Metal;
  cathode: Metal;
  deltaVolts: number;
  risk: Risk;
  /** Why the risk is what it is, in one sentence each. */
  reasons: string[];
}

export function galvanicCheck(aKey: string, bKey: string, area: AreaRatio): GalvanicResult {
  const a = METALS.find((m) => m.key === aKey);
  const b = METALS.find((m) => m.key === bKey);
  if (!a || !b) throw new RangeError("Unknown metal.");
  const [anode, cathode] = a.volts <= b.volts ? [a, b] : [b, a];
  const delta = Math.round((cathode.volts - anode.volts) * 1000) / 1000;
  let level = delta < 0.05 ? 0 : delta < 0.15 ? 1 : delta < 0.25 ? 2 : 3;
  const reasons = [
    delta < 0.05
      ? `${anode.name} and ${cathode.name} sit within 0.05 V of each other, so the couple drives little current.`
      : `${anode.name} is ${delta.toFixed(2)} V more active than ${cathode.name}, so it becomes the anode and corrodes faster.`,
  ];
  if (area === "small_anode" && level > 0) {
    level = Math.min(3, level + 1);
    reasons.push("A small anode against a large cathode concentrates the attack on the anode: the worst arrangement.");
  } else if (area === "large_anode" && level > 0) {
    level = Math.max(0, level - 1);
    reasons.push("A large anode spreads the current thinly, which slows the attack.");
  }
  if (level >= 2) reasons.push("Isolate the joint (insulating washers and sleeves), coat the cathode, or choose closer metals.");
  return { anode, cathode, deltaVolts: delta, risk: ORDER[level]!, reasons };
}
