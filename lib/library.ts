// The Phase 1 reference library in the app: mechanisms, recommendations and context questions.
// Mirrors supabase/migrations (reference data and the D5 draft library); lib/library.test.ts
// fails if the two drift apart.

import type { Severity } from "./grading/types";

export interface MechanismDef {
  code: string;
  name: string;
  /** MIC: listed as a possibility only, never ranked first (C17). */
  possibilityOnly: boolean;
  escalation: "suspected_cui" | null;
}

export const MECHANISMS: readonly MechanismDef[] = [
  { code: "uniform", name: "Uniform corrosion", possibilityOnly: false, escalation: null },
  { code: "pitting", name: "Pitting corrosion", possibilityOnly: false, escalation: null },
  { code: "galvanic", name: "Galvanic corrosion", possibilityOnly: false, escalation: null },
  { code: "crevice", name: "Crevice corrosion", possibilityOnly: false, escalation: null },
  { code: "cui", name: "Corrosion under insulation (CUI)", possibilityOnly: false, escalation: "suspected_cui" },
  { code: "coating_breakdown_underfilm", name: "Coating breakdown with underfilm rust", possibilityOnly: false, escalation: null },
  { code: "mic", name: "Microbiologically influenced corrosion (possible)", possibilityOnly: true, escalation: null },
];

export interface RecommendationDef {
  code: string;
  version: number;
  text: string;
  minSeverity: Severity | null;
}

export const RECOMMENDATIONS: readonly RecommendationDef[] = [
  { code: "monitor_normal_interval", version: 1, text: "Monitor this point at the normal inspection interval.", minSeverity: null },
  { code: "reinspect_sooner", version: 1, text: "Re-inspect this point sooner than the normal interval.", minSeverity: "S2" },
  { code: "spot_repair_coating", version: 1, text: "Spot-repair the coating: clean the rusted area to bare metal, prime and recoat.", minSeverity: "S2" },
  { code: "plan_coating_maintenance", version: 1, text: "Plan coating maintenance for this area: surface preparation and a full recoat.", minSeverity: "S2" },
  { code: "ut_thickness_grid", version: 1, text: "Measure wall thickness with an ultrasonic (UT) grid at this point before the next interval.", minSeverity: "S3" },
  { code: "pit_depth_measurement", version: 1, text: "Measure the deepest pits with a pit gauge or depth micrometer.", minSeverity: "S3" },
  { code: "crack_ndt", version: 1, text: "Check for cracking with dye-penetrant or magnetic-particle testing.", minSeverity: null },
  { code: "remove_insulation_inspect", version: 1, text: "Remove the insulation at this point and inspect the steel underneath.", minSeverity: null },
  { code: "check_dissimilar_metal_contact", version: 1, text: "Check for contact with a different metal and isolate the joint.", minSeverity: null },
  { code: "seal_crevice", version: 1, text: "Clean and seal the joint or crevice so water cannot collect in it.", minSeverity: null },
  { code: "improve_drainage", version: 1, text: "Remove standing water and improve drainage at this point.", minSeverity: null },
  { code: "sample_deposits", version: 1, text: "Sample the deposits for microbiological testing before cleaning them off.", minSeverity: null },
  { code: "confirm_not_staining", version: 1, text: "Confirm whether the discolouration is rust or staining (wipe and scrape test) before acting.", minSeverity: null },
  { code: "refer_qualified_inspector", version: 1, text: "Stop and refer this finding to a qualified inspector now.", minSeverity: "S4" },
];

export type QuestionDef =
  | { key: string; prompt: string; answerType: "boolean"; options: null; sortOrder: number }
  | { key: string; prompt: string; answerType: "number"; options: null; sortOrder: number }
  | { key: string; prompt: string; answerType: "single_choice"; options: readonly string[]; sortOrder: number };

export const QUESTIONS: readonly QuestionDef[] = [
  { key: "exposure", prompt: "How exposed is the surface?", answerType: "single_choice", options: ["Sheltered or indoors", "Open to weather", "Splash or spray zone", "Immersed or buried"], sortOrder: 10 },
  { key: "coating_condition", prompt: "What does the coating look like around the rust?", answerType: "single_choice", options: ["Intact", "Blistered", "Cracked or flaking", "Missing"], sortOrder: 20 },
  { key: "standing_water", prompt: "Is there standing water or ponding on or next to the surface?", answerType: "boolean", options: null, sortOrder: 30 },
  { key: "crevice_present", prompt: "Is the rust at a joint, lap, flange, or under a gasket, washer or bolt head?", answerType: "boolean", options: null, sortOrder: 40 },
  { key: "dissimilar_metal_contact", prompt: "Is the steel touching a different metal (fittings, bolts, supports, copper or stainless parts)?", answerType: "boolean", options: null, sortOrder: 50 },
  { key: "deposits_present", prompt: "Are there slimy, black or nodular deposits on the surface?", answerType: "boolean", options: null, sortOrder: 60 },
  { key: "possible_staining_source", prompt: "Could the marks be staining from something above (run-off, chemicals, bird droppings)?", answerType: "boolean", options: null, sortOrder: 70 },
  { key: "years_since_coating", prompt: "About how many years since this surface was last coated? Skip if unknown.", answerType: "number", options: null, sortOrder: 80 },
];

export const mechanismName = (code: string) => MECHANISMS.find((m) => m.code === code)?.name ?? code;
export const recommendationText = (code: string) => RECOMMENDATIONS.find((r) => r.code === code)?.text ?? code;
