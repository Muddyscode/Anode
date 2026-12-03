import { describe, expect, it } from "vitest";
import { ExplainInput, ExplainOutput, checkExplainOutput } from "@/contracts/findings";
import { MECHANISMS, RECOMMENDATIONS } from "@/lib/library";
import { explainByRules, recommendationsAllowedAt } from "./rules";

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const input = (over: { severity?: "S1" | "S2" | "S3" | "S4"; answers?: [string, unknown][]; insulated?: boolean; pct?: number } = {}) =>
  ExplainInput.parse({
    grade: { gradeValue: 3, severity: over.severity ?? "S2", confidence: "high" },
    measurement: { percentAreaRusted: over.pct ?? 0.8, modelConfidence: 0.93 },
    asset: { assetType: "tank", material: "carbon_steel", coatingStatus: "coated", environment: "atmospheric_marine", isInsulated: over.insulated ?? false },
    answers: (over.answers ?? []).map(([k, v], i) => ({ answerId: uuid(i + 1), questionKey: k, prompt: k, value: v })),
    allowedMechanisms: MECHANISMS.map((m) => ({ code: m.code, name: m.name, possibilityOnly: m.possibilityOnly })),
    allowedRecommendations: RECOMMENDATIONS.map((r) => ({ code: r.code, text: r.text })),
  });

describe("explainByRules", () => {
  it("always passes the explain contract and the library check", () => {
    for (const severity of ["S1", "S2", "S3", "S4"] as const) {
      const i = input({ severity, answers: [["deposits_present", true], ["crevice_present", true], ["dissimilar_metal_contact", true], ["coating_condition", "Blistered"]] });
      const out = explainByRules(i, "rusting");
      expect(ExplainOutput.safeParse(out).success).toBe(true);
      expect(checkExplainOutput(out, i)).toEqual([]);
      expect(out.hypotheses.length).toBeLessThanOrEqual(3);
    }
  });
  it("ranks crevice first at a joint and cites the answer", () => {
    const out = explainByRules(input({ answers: [["crevice_present", true]] }), "rusting");
    expect(out.hypotheses[0]?.mechanismCode).toBe("crevice");
    expect(out.hypotheses[0]?.evidenceAnswerIds).toEqual([uuid(1)]);
    expect(out.recommendationCodes).toContain("seal_crevice");
  });
  it("MIC is never ranked first", () => {
    const out = explainByRules(input({ answers: [["deposits_present", true]] }), "rusting");
    expect(out.hypotheses[0]?.mechanismCode).not.toBe("mic");
    expect(out.hypotheses.map((h) => h.mechanismCode)).toContain("mic");
  });
  it("insulated assets list CUI; S4 refers to an inspector first", () => {
    const out = explainByRules(input({ insulated: true, severity: "S4" }), "rusting");
    expect(out.hypotheses[0]?.mechanismCode).toBe("cui");
    expect(out.recommendationCodes[0]).toBe("refer_qualified_inspector");
  });
  it("flags possible staining and offers the wipe test", () => {
    const out = explainByRules(input({ answers: [["possible_staining_source", true]] }), "rusting");
    expect(out.possibleStaining).toBe(true);
    expect(out.recommendationCodes).toContain("confirm_not_staining");
  });
  it("S1 offers only recommendations without a minimum severity", () => {
    const out = explainByRules(input({ severity: "S1" }), "rusting");
    expect(out.recommendationCodes).toEqual(["monitor_normal_interval"]);
    expect(recommendationsAllowedAt("S1").every((r) => r.minSeverity === null)).toBe(true);
    expect(recommendationsAllowedAt("S4")).toHaveLength(RECOMMENDATIONS.length);
  });
  it("pitting and broad rust", () => {
    const out = explainByRules(input({ severity: "S3", pct: 12 }), "pitting");
    expect(out.hypotheses.map((h) => h.mechanismCode)).toEqual(["pitting", "uniform"]);
    expect(out.recommendationCodes).toEqual(expect.arrayContaining(["pit_depth_measurement", "ut_thickness_grid", "plan_coating_maintenance"]));
  });
});
