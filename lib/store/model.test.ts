import { describe, expect, it } from "vitest";
import { gradeMeasurement } from "@/lib/grading";
import {
  EMPTY,
  RuleError,
  acknowledgeEscalation,
  addInspection,
  createAsset,
  createReport,
  deleteDraftReport,
  ensurePoint,
  finalSeverity,
  inspectionStatus,
  latestByPoint,
  removeFromReport,
  reviewFinding,
  signReport,
  signingBlockers,
  voidReport,
  waitingForSignoff,
  worstSeverity,
  type Asset,
  type Ctx,
  type State,
} from "./model";

let n = 0;
const ctx = (): Ctx => ({ now: `2026-12-03T10:${String(n).padStart(2, "0")}:00.000Z`, id: () => `id-${++n}` });
const assetFields: Omit<Asset, "id" | "createdAt"> = {
  name: "Tank T-04",
  assetType: "tank",
  material: "carbon_steel",
  coatingStatus: "coated",
  environment: "atmospheric_marine",
  location: "Jetty 2",
  isInsulated: false,
  isPressureContaining: false,
  failureCouldInjure: false,
};

function setup(escalations: State["inspections"][number]["escalations"] = []) {
  let s: State = { ...EMPTY, profile: { name: "Ada Obi", qualification: "NACE CIP 2" } };
  const [s1, asset] = createAsset(s, ctx(), assetFields);
  const [s2, point] = ensurePoint(s1, ctx(), asset.id, "North shell");
  const grade = gradeMeasurement({ percentAreaRusted: 0.8, modelConfidence: 0.95, defectType: "rusting" });
  const [s3, insp] = addInspection(s2, ctx(), {
    assetId: asset.id,
    pointId: point.id,
    photo: { id: "p1", widthPx: 1280, heightPx: 960, scale: "ruler", mimeType: "image/jpeg" },
    defectType: "rusting",
    answers: [],
    measurement: { modelName: "m", modelVersion: "1", percentAreaRusted: 0.8, modelConfidence: 0.95, outline: { type: "MultiPolygon", coordinates: [] } },
    grade,
    explanation: { hypotheses: [], recommendationCodes: [], additionalEscalations: [], possibleStaining: false, summary: "S", source: "rules", model: null },
    escalations,
  });
  s = s3;
  return { s, asset, point, insp };
}

describe("assets and points", () => {
  it("asset names are unique and required", () => {
    const { s } = setup();
    expect(() => createAsset(s, ctx(), assetFields)).toThrow(RuleError);
    expect(() => createAsset(s, ctx(), { ...assetFields, name: "  " })).toThrow("Give the asset a name.");
  });
  it("a point label is reused within an asset, case-insensitively", () => {
    const { s, asset, point } = setup();
    const [s2, again] = ensurePoint(s, ctx(), asset.id, "north SHELL");
    expect(again.id).toBe(point.id);
    expect(s2.points).toHaveLength(1);
    expect(() => ensurePoint(s, ctx(), "nope", "A")).toThrow("Choose an asset first.");
  });
});

describe("review", () => {
  it("accept makes it ready; reject needs a reason", () => {
    const { s, insp } = setup();
    expect(inspectionStatus(s, insp)).toBe("needs_review");
    expect(() => reviewFinding(s, ctx(), insp.id, { decision: "reject", reason: " " })).toThrow(RuleError);
    const s2 = reviewFinding(s, ctx(), insp.id, { decision: "accept" });
    expect(inspectionStatus(s2, s2.inspections[0]!)).toBe("ready");
    expect(s2.audit.at(-1)?.action).toBe("finding_accepted");
    const s3 = reviewFinding(s, ctx(), insp.id, { decision: "reject", reason: "Staining, not rust." });
    expect(inspectionStatus(s3, s3.inspections[0]!)).toBe("rejected");
  });
  it("D3: an inspector edit may set S1; raising to S4 adds the escalation", () => {
    const { s, insp } = setup();
    const s1 = reviewFinding(s, ctx(), insp.id, { decision: "edit", reason: "Bloom only.", severity: "S1", summary: "Light bloom." });
    expect(finalSeverity(s1.inspections[0]!)).toBe("S1");
    const s4 = reviewFinding(s, ctx(), insp.id, { decision: "edit", reason: "Deep pits seen.", severity: "S4", summary: "Pitting." });
    expect(s4.inspections[0]!.escalations.map((e) => e.reason)).toEqual(["severity_s4"]);
    expect(inspectionStatus(s4, s4.inspections[0]!)).toBe("needs_acknowledgement");
    expect(() => reviewFinding(s, ctx(), insp.id, { decision: "edit", reason: "", severity: "S2", summary: "x" })).toThrow(RuleError);
  });
  it("escalations need a note before the inspection is ready", () => {
    const { s, insp } = setup([{ reason: "injury_risk", source: "grading_rules", acknowledgedAt: null, acknowledgedBy: null, note: null }]);
    const s2 = reviewFinding(s, ctx(), insp.id, { decision: "accept" });
    expect(inspectionStatus(s2, s2.inspections[0]!)).toBe("needs_acknowledgement");
    expect(() => acknowledgeEscalation(s2, ctx(), insp.id, "injury_risk", "")).toThrow(RuleError);
    const s3 = acknowledgeEscalation(s2, ctx(), insp.id, "injury_risk", "Area barriered off.");
    expect(inspectionStatus(s3, s3.inspections[0]!)).toBe("ready");
    expect(s3.inspections[0]!.escalations[0]!.acknowledgedBy).toBe("Ada Obi");
  });
});

describe("reports (D7)", () => {
  it("cannot be signed until every finding is reviewed, then locks them", () => {
    const { s, insp } = setup();
    const [s1, r] = createReport(s, ctx(), "Jetty survey", [insp.id]);
    expect(r.number).toBe("ANO-0001");
    expect(signingBlockers(s1, r.id)).toEqual(["North shell: review the finding."]);
    expect(() => signReport(s1, ctx(), r.id, "a".repeat(64))).toThrow(RuleError);
    const s2 = reviewFinding(s1, ctx(), insp.id, { decision: "accept" });
    const s3 = signReport(s2, ctx(), r.id, "a".repeat(64));
    expect(s3.reports[0]!.status).toBe("signed");
    expect(s3.reports[0]!.signer?.qualification).toBe("NACE CIP 2");
    expect(inspectionStatus(s3, s3.inspections[0]!)).toBe("reported");
    expect(() => reviewFinding(s3, ctx(), insp.id, { decision: "reject", reason: "x" })).toThrow("signed report");
    expect(() => createReport(s3, ctx(), "Again", [insp.id])).toThrow(RuleError);
  });
  it("signing needs a name and qualification", () => {
    const { s, insp } = setup();
    const s1 = reviewFinding({ ...s, profile: null }, ctx(), insp.id, { decision: "accept" });
    const [s2, r] = createReport(s1, ctx(), "T", [insp.id]);
    expect(signingBlockers(s2, r.id)).toEqual(["Add your name and qualification in Settings."]);
  });
  it("void needs a reason, unlocks the findings and can be reissued", () => {
    const { s, insp } = setup();
    const s1 = reviewFinding(s, ctx(), insp.id, { decision: "accept" });
    const [s2, r] = createReport(s1, ctx(), "T", [insp.id]);
    const s3 = signReport(s2, ctx(), r.id, "b".repeat(64));
    expect(() => voidReport(s3, ctx(), r.id, " ")).toThrow(RuleError);
    const s4 = voidReport(s3, ctx(), r.id, "Wrong point label.");
    expect(s4.reports[0]!.status).toBe("void");
    expect(inspectionStatus(s4, s4.inspections[0]!)).toBe("ready");
    const [s5, re] = createReport(s4, ctx(), "T (reissued)", [insp.id], r.id);
    expect(s5.reports.find((x) => x.id === r.id)?.replacedById).toBe(re.id);
    expect(re.number).toBe("ANO-0002");
    expect(() => voidReport(s5, ctx(), re.id, "x")).toThrow("Only a signed report");
    const s6 = deleteDraftReport(s5, re.id);
    expect(s6.reports.find((x) => x.id === r.id)?.replacedById).toBeNull();
  });
  it("report contents", () => {
    const { s, insp } = setup();
    expect(() => createReport(s, ctx(), "T", [])).toThrow(RuleError);
    const [s1, r] = createReport(s, ctx(), "T", [insp.id]);
    expect(() => removeFromReport(s1, r.id, insp.id)).toThrow("at least one");
  });
});

describe("queries", () => {
  it("worst severity, latest per point and the waiting count", () => {
    expect(worstSeverity(["S2", "S4", "S1"])).toBe("S4");
    expect(worstSeverity([])).toBeNull();
    const { s, asset, point } = setup();
    expect(latestByPoint(s, asset.id).get(point.id)).toBeTruthy();
    expect(waitingForSignoff(s)).toBe(1);
  });
});
