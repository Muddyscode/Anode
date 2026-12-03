// The rule-based explain draft. Used when the Claude explain step is not configured or fails, so
// every finding still carries ranked mechanisms and library recommendations. Same contract as
// Claude's output (ExplainOutput), checked the same way (checkExplainOutput).

import type { z } from "zod";
import { severityRank } from "@/contracts/common";
import type { ExplainInput, ExplainOutput } from "@/contracts/findings";
import type { Severity } from "@/lib/grading/types";
import { RECOMMENDATIONS } from "@/lib/library";

type Input = z.infer<typeof ExplainInput>;
type Output = z.infer<typeof ExplainOutput>;
type Answer = Input["answers"][number];

const yes = (a: Answer | undefined) => a?.value === true;

/** Recommendations offered at this severity (C24): no minimum, or a minimum at or below it. */
export function recommendationsAllowedAt(severity: Severity) {
  return RECOMMENDATIONS.filter((r) => r.minSeverity === null || severityRank(r.minSeverity) <= severityRank(severity));
}

export function explainByRules(input: Input, defectType: string): Output {
  const by = new Map(input.answers.map((a) => [a.questionKey, a]));
  const severity = input.grade.severity;
  const allowedMech = new Set(input.allowedMechanisms.map((m) => m.code));
  const candidates: { code: string; weight: number; evidence: string; answers: Answer[] }[] = [];
  const add = (code: string, weight: number, evidence: string, answers: (Answer | undefined)[] = []) => {
    if (allowedMech.has(code)) candidates.push({ code, weight, evidence, answers: answers.filter((a): a is Answer => !!a) });
  };

  const coating = by.get("coating_condition");
  const coatingValue = typeof coating?.value === "string" ? coating.value : null;
  const pct = input.measurement.percentAreaRusted;

  if (defectType === "pitting") add("pitting", 90, "Pitting was recorded as the defect type at capture; pit depth needs a gauge, not a photo.");
  if (input.asset.isInsulated) add("cui", 85, "The asset is insulated, so corrosion under the insulation cannot be ruled out from the outside.");
  if (yes(by.get("crevice_present"))) {
    add("crevice", 80, "Rust sits at a joint, lap or fastener where water and salts collect.", [by.get("crevice_present"), by.get("standing_water")]);
  }
  if (yes(by.get("dissimilar_metal_contact"))) {
    add("galvanic", 75, "The steel touches a different metal, which can drive the steel to corrode faster.", [by.get("dissimilar_metal_contact")]);
  }
  if (coatingValue && coatingValue !== "Intact") {
    add(
      "coating_breakdown_underfilm",
      70,
      `The coating around the rust is ${coatingValue.toLowerCase()}, consistent with rust spreading beneath the film.`,
      [coating],
    );
  }
  if (yes(by.get("standing_water")) && !yes(by.get("crevice_present"))) {
    add("uniform", 60, "Standing water keeps the surface wet, which drives general rusting.", [by.get("standing_water")]);
  }
  add(
    "uniform",
    pct > 8 ? 55 : 40,
    pct > 8
      ? `Rust covers ${pct.toFixed(1)}% of the area, spread broadly rather than at one point.`
      : `Rust spots are spread across ${pct.toFixed(2)}% of the coated area without a single source.`,
  );
  if (yes(by.get("deposits_present"))) {
    add("mic", 30, "Slimy or nodular deposits were reported; microbiological activity is possible and needs a sample to confirm.", [by.get("deposits_present")]);
  }

  // Strongest evidence first, one per mechanism, MIC never first (C17), at most three (R7).
  const seen = new Set<string>();
  let ranked = candidates
    .sort((a, b) => b.weight - a.weight)
    .filter((c) => (seen.has(c.code) ? false : (seen.add(c.code), true)));
  if (ranked[0]?.code === "mic") ranked = [...ranked.slice(1, 2), ranked[0], ...ranked.slice(2)];
  ranked = ranked.slice(0, 3);

  const possibleStaining = yes(by.get("possible_staining_source"));
  const recs: string[] = [];
  const offer = (code: string) => {
    if (!recs.includes(code) && recommendationsAllowedAt(severity).some((r) => r.code === code)) recs.push(code);
  };
  if (severity === "S4") offer("refer_qualified_inspector");
  if (possibleStaining) offer("confirm_not_staining");
  if (defectType === "suspected_cracking") offer("crack_ndt");
  for (const c of ranked) {
    if (c.code === "cui") offer("remove_insulation_inspect");
    if (c.code === "crevice") offer("seal_crevice");
    if (c.code === "galvanic") offer("check_dissimilar_metal_contact");
    if (c.code === "pitting") offer("pit_depth_measurement");
    if (c.code === "mic") offer("sample_deposits");
  }
  if (yes(by.get("standing_water"))) offer("improve_drainage");
  if (severityRank(severity) >= 2) offer("ut_thickness_grid");
  if (severity === "S2" || severity === "S3") offer(pct > 8 ? "plan_coating_maintenance" : "spot_repair_coating");
  if (severity === "S2") offer("reinspect_sooner");
  if (severity === "S1") offer("monitor_normal_interval");

  const lead = ranked[0];
  const leadName = input.allowedMechanisms.find((m) => m.code === lead?.code)?.name.toLowerCase() ?? "corrosion";
  const summary =
    `Ri ${input.grade.gradeValue}: ${pct.toFixed(2)}% of the coated area is rusted. ` +
    `The most likely mechanism is ${leadName}.` +
    (possibleStaining ? " Some marks may be staining rather than rust; confirm before acting." : "");

  return {
    hypotheses: ranked.map((c) => ({
      mechanismCode: c.code,
      visualEvidence: c.evidence,
      evidenceAnswerIds: [...new Set(c.answers.map((a) => a.answerId))],
    })),
    recommendationCodes: recs.slice(0, 5),
    additionalEscalations: [],
    possibleStaining,
    summary,
  };
}
