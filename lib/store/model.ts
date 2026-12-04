// Anode's local data model and the rules that guard it. Pure functions over one State value, so
// every rule is unit-tested without a browser. The app keeps State in IndexedDB on the device
// (lib/store/db.ts); the Supabase schema in supabase/ is the same model for when accounts arrive.

import type { z } from "zod";
import { severityRank } from "@/contracts/common";
import type { DefectType as DefectTypeSchema, EscalationReason, ScaleReference as ScaleSchema } from "@/contracts/common";
import type { ExplainOutput } from "@/contracts/findings";
import type { AiGrade } from "@/lib/grading";
import type { Severity } from "@/lib/grading/types";
import type { Measurement } from "@/lib/vision/measure";

export type DefectType = z.infer<typeof DefectTypeSchema>;
export type ScaleReference = z.infer<typeof ScaleSchema>;
export type EscalationCode = z.infer<typeof EscalationReason>;

export interface Profile {
  name: string;
  qualification: string;
}

export interface Asset {
  id: string;
  name: string;
  assetType: "pipe" | "tank" | "beam" | "hull_plate" | "bolt" | "structure" | "other";
  material: "carbon_steel" | "low_alloy_steel" | "galvanised_steel";
  coatingStatus: "coated";
  environment: "atmospheric_rural" | "atmospheric_urban" | "atmospheric_industrial" | "atmospheric_marine" | "immersed" | "buried" | "indoor" | "other";
  location: string;
  isInsulated: boolean;
  isPressureContaining: boolean;
  failureCouldInjure: boolean;
  createdAt: string;
}

export interface Point {
  id: string;
  assetId: string;
  label: string;
  createdAt: string;
}

export interface Answer {
  answerId: string;
  questionKey: string;
  value: string | number | boolean;
}

export interface EscalationState {
  reason: EscalationCode;
  source: "grading_rules" | "explain_step" | "inspector";
  acknowledgedAt: string | null;
  acknowledgedBy: string | null;
  note: string | null;
}

export interface Review {
  decision: "accept" | "edit" | "reject";
  reason: string | null;
  severity: Severity | null;
  summary: string | null;
  at: string;
  by: string;
}

export interface Inspection {
  id: string;
  assetId: string;
  pointId: string;
  createdAt: string;
  photo: { id: string; widthPx: number; heightPx: number; scale: ScaleReference; mimeType: string };
  defectType: DefectType;
  answers: Answer[];
  measurement: Measurement;
  grade: AiGrade;
  explanation: z.infer<typeof ExplainOutput> & { source: "claude" | "rules"; model: string | null };
  escalations: EscalationState[];
  review: Review | null;
}

export interface Report {
  id: string;
  number: string;
  title: string;
  inspectionIds: string[];
  status: "draft" | "signed" | "void";
  createdAt: string;
  signedAt: string | null;
  signer: Profile | null;
  sha256: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  replacesId: string | null;
  replacedById: string | null;
}

export type AuditAction =
  | "inspection_created"
  | "finding_accepted"
  | "finding_edited"
  | "finding_rejected"
  | "escalation_acknowledged"
  | "report_created"
  | "report_signed"
  | "report_voided";

export interface AuditEvent {
  id: string;
  at: string;
  action: AuditAction;
  actor: string;
  subject: string;
  detail: string;
}

export interface State {
  version: 1;
  profile: Profile | null;
  assets: Asset[];
  points: Point[];
  inspections: Inspection[];
  reports: Report[];
  audit: AuditEvent[];
}

export const EMPTY: State = { version: 1, profile: null, assets: [], points: [], inspections: [], reports: [], audit: [] };

export class RuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RuleError";
  }
}

export interface Ctx {
  now: string;
  id: () => string;
}

const actorOf = (s: State) => s.profile?.name ?? "Inspector";
const audit = (s: State, ctx: Ctx, action: AuditAction, subject: string, detail: string): AuditEvent[] => [
  ...s.audit,
  { id: ctx.id(), at: ctx.now, action, actor: actorOf(s), subject, detail },
];
const need = (text: string | null | undefined, message: string) => {
  const t = (text ?? "").trim();
  if (!t) throw new RuleError(message);
  return t;
};

// Assets and points ----------------------------------------------------------------------

export function createAsset(s: State, ctx: Ctx, a: Omit<Asset, "id" | "createdAt">): [State, Asset] {
  const name = need(a.name, "Give the asset a name.");
  if (s.assets.some((x) => x.name.toLowerCase() === name.toLowerCase())) throw new RuleError(`An asset called ${name} already exists.`);
  const asset: Asset = { ...a, name, location: a.location.trim(), id: ctx.id(), createdAt: ctx.now };
  return [{ ...s, assets: [...s.assets, asset] }, asset];
}

/** Points are unique by label within an asset (case-insensitive); an existing label is reused. */
export function ensurePoint(s: State, ctx: Ctx, assetId: string, label: string): [State, Point] {
  const clean = need(label, "Name the inspection point, for example North shell, 1 m.");
  if (!s.assets.some((a) => a.id === assetId)) throw new RuleError("Choose an asset first.");
  const found = s.points.find((p) => p.assetId === assetId && p.label.toLowerCase() === clean.toLowerCase());
  if (found) return [s, found];
  const point: Point = { id: ctx.id(), assetId, label: clean, createdAt: ctx.now };
  return [{ ...s, points: [...s.points, point] }, point];
}

// Inspections, review and escalations ------------------------------------------------------

export function addInspection(s: State, ctx: Ctx, i: Omit<Inspection, "id" | "createdAt" | "review">): [State, Inspection] {
  const inspection: Inspection = { ...i, id: ctx.id(), createdAt: ctx.now, review: null };
  return [
    { ...s, inspections: [...s.inspections, inspection], audit: audit(s, ctx, "inspection_created", inspection.id, `Ri ${i.grade.gradeValue}, ${i.grade.severity}`) },
    inspection,
  ];
}

export function lockingReport(s: State, inspectionId: string): Report | undefined {
  return s.reports.find((r) => r.status === "signed" && r.inspectionIds.includes(inspectionId));
}

export type InspectionStatus = "needs_review" | "needs_acknowledgement" | "ready" | "rejected" | "reported";

export function inspectionStatus(s: State, i: Inspection): InspectionStatus {
  if (lockingReport(s, i.id)) return "reported";
  if (!i.review) return "needs_review";
  if (i.review.decision === "reject") return "rejected";
  if (i.escalations.some((e) => !e.acknowledgedAt)) return "needs_acknowledgement";
  return "ready";
}

export const STATUS_LABEL: Record<InspectionStatus, string> = {
  needs_review: "Needs review",
  needs_acknowledgement: "Escalation open",
  ready: "Ready to sign",
  rejected: "Rejected",
  reported: "Reported",
};

/** The severity that stands: the inspector's edit if there is one, else the AI grade. */
export const finalSeverity = (i: Inspection): Severity => (i.review?.decision === "edit" && i.review.severity ? i.review.severity : i.grade.severity);
export const finalSummary = (i: Inspection): string => (i.review?.decision === "edit" && i.review.summary ? i.review.summary : i.explanation.summary);

function updateInspection(s: State, id: string, f: (i: Inspection) => Inspection): State {
  const target = s.inspections.find((i) => i.id === id);
  if (!target) throw new RuleError("That inspection no longer exists.");
  if (lockingReport(s, id)) throw new RuleError("This inspection is in a signed report. Void the report to change it.");
  return { ...s, inspections: s.inspections.map((i) => (i.id === id ? f(i) : i)) };
}

export function reviewFinding(
  s: State,
  ctx: Ctx,
  id: string,
  r: { decision: "accept" } | { decision: "reject"; reason: string } | { decision: "edit"; reason: string; severity: Severity; summary: string },
): State {
  const by = actorOf(s);
  let review: Review;
  if (r.decision === "accept") review = { decision: "accept", reason: null, severity: null, summary: null, at: ctx.now, by };
  else if (r.decision === "reject") review = { decision: "reject", reason: need(r.reason, "Say why the finding is rejected."), severity: null, summary: null, at: ctx.now, by };
  else
    review = {
      decision: "edit",
      reason: need(r.reason, "Say why you changed the finding. Edits are kept as feedback for the model."),
      severity: r.severity,
      summary: need(r.summary, "The finding needs a summary."),
      at: ctx.now,
      by,
    };
  const next = updateInspection(s, id, (i) => {
    let escalations = i.escalations;
    // An inspector who raises a finding to S4 raises the S4 escalation too (rule 5).
    if (review.severity === "S4" && !escalations.some((e) => e.reason === "severity_s4")) {
      escalations = [...escalations, { reason: "severity_s4", source: "inspector", acknowledgedAt: null, acknowledgedBy: null, note: null }];
    }
    return { ...i, review, escalations };
  });
  const action = r.decision === "accept" ? "finding_accepted" : r.decision === "reject" ? "finding_rejected" : "finding_edited";
  const detail = r.decision === "edit" ? `${severityLabel(r.severity)}. ${review.reason}` : (review.reason ?? "Accepted as drafted.");
  return { ...next, audit: audit(s, ctx, action, id, detail) };
}

const severityLabel = (sv: Severity) => `Severity ${sv}`;

export function acknowledgeEscalation(s: State, ctx: Ctx, id: string, reason: EscalationCode, note: string): State {
  const clean = need(note, "Write what you did about this escalation.");
  const next = updateInspection(s, id, (i) => ({
    ...i,
    escalations: i.escalations.map((e) => (e.reason === reason ? { ...e, acknowledgedAt: ctx.now, acknowledgedBy: actorOf(s), note: clean } : e)),
  }));
  return { ...next, audit: audit(s, ctx, "escalation_acknowledged", id, `${reason}: ${clean}`) };
}

// Reports -------------------------------------------------------------------------------

export function nextReportNumber(s: State): string {
  return `ANO-${String(s.reports.length + 1).padStart(4, "0")}`;
}

export function createReport(s: State, ctx: Ctx, title: string, inspectionIds: string[], replacesId: string | null = null): [State, Report] {
  const clean = need(title, "Give the report a title.");
  const ids = [...new Set(inspectionIds)];
  if (ids.length === 0) throw new RuleError("A report covers at least one inspection.");
  for (const id of ids) {
    const i = s.inspections.find((x) => x.id === id);
    if (!i) throw new RuleError("That inspection no longer exists.");
    if (lockingReport(s, id)) throw new RuleError("An inspection can be in only one signed report.");
  }
  const report: Report = {
    id: ctx.id(),
    number: nextReportNumber(s),
    title: clean,
    inspectionIds: ids,
    status: "draft",
    createdAt: ctx.now,
    signedAt: null,
    signer: null,
    sha256: null,
    voidedAt: null,
    voidReason: null,
    replacesId,
    replacedById: null,
  };
  const reports = s.reports.map((r) => (r.id === replacesId ? { ...r, replacedById: report.id } : r));
  return [{ ...s, reports: [...reports, report], audit: audit(s, ctx, "report_created", report.id, `${report.number}: ${clean}`) }, report];
}

/** Why a draft report cannot be signed yet, one line per problem; empty when it can. */
export function signingBlockers(s: State, reportId: string): string[] {
  const r = s.reports.find((x) => x.id === reportId);
  if (!r) return ["That report no longer exists."];
  if (r.status !== "draft") return [`This report is ${r.status}.`];
  const out: string[] = [];
  if (!s.profile?.name.trim() || !s.profile.qualification.trim()) out.push("Add your name and qualification in Settings.");
  for (const id of r.inspectionIds) {
    const i = s.inspections.find((x) => x.id === id);
    if (!i) continue;
    const point = s.points.find((p) => p.id === i.pointId)?.label ?? "A point";
    const st = inspectionStatus(s, i);
    if (st === "needs_review") out.push(`${point}: review the finding.`);
    if (st === "needs_acknowledgement") out.push(`${point}: acknowledge the escalation.`);
    if (st === "rejected") out.push(`${point}: the finding was rejected; remove it or capture again.`);
    if (st === "reported") out.push(`${point}: already in a signed report.`);
  }
  return out;
}

export function signReport(s: State, ctx: Ctx, reportId: string, sha256: string): State {
  const blockers = signingBlockers(s, reportId);
  if (blockers.length) throw new RuleError(blockers[0]!);
  const signer = { ...s.profile! };
  return {
    ...s,
    reports: s.reports.map((r) => (r.id === reportId ? { ...r, status: "signed", signedAt: ctx.now, signer, sha256 } : r)),
    audit: audit(s, ctx, "report_signed", reportId, `Signed by ${signer.name}, ${signer.qualification}. SHA-256 ${sha256.slice(0, 16)}`),
  };
}

export function removeFromReport(s: State, reportId: string, inspectionId: string): State {
  const r = s.reports.find((x) => x.id === reportId);
  if (!r || r.status !== "draft") throw new RuleError("Only a draft report can change.");
  if (r.inspectionIds.length === 1) throw new RuleError("A report covers at least one inspection.");
  return { ...s, reports: s.reports.map((x) => (x.id === reportId ? { ...x, inspectionIds: x.inspectionIds.filter((i) => i !== inspectionId) } : x)) };
}

/** D7: a signed report is never edited. It is voided with a reason and, if needed, reissued. */
export function voidReport(s: State, ctx: Ctx, reportId: string, reason: string): State {
  const clean = need(reason, "Say why the report is void.");
  const r = s.reports.find((x) => x.id === reportId);
  if (!r || r.status !== "signed") throw new RuleError("Only a signed report can be voided.");
  return {
    ...s,
    reports: s.reports.map((x) => (x.id === reportId ? { ...x, status: "void", voidedAt: ctx.now, voidReason: clean } : x)),
    audit: audit(s, ctx, "report_voided", reportId, clean),
  };
}

export function deleteDraftReport(s: State, reportId: string): State {
  const r = s.reports.find((x) => x.id === reportId);
  if (!r || r.status !== "draft") throw new RuleError("Only a draft report can be deleted.");
  return { ...s, reports: s.reports.filter((x) => x.id !== reportId).map((x) => (x.replacedById === reportId ? { ...x, replacedById: null } : x)) };
}

// Queries -------------------------------------------------------------------------------

export const worstSeverity = (list: Severity[]): Severity | null =>
  list.reduce<Severity | null>((w, x) => (w === null || severityRank(x) > severityRank(w) ? x : w), null);

export function latestByPoint(s: State, assetId: string): Map<string, Inspection> {
  const out = new Map<string, Inspection>();
  for (const i of s.inspections) {
    if (i.assetId !== assetId) continue;
    const prev = out.get(i.pointId);
    if (!prev || prev.createdAt <= i.createdAt) out.set(i.pointId, i);
  }
  return out;
}

export const waitingForSignoff = (s: State) => s.inspections.filter((i) => ["needs_review", "needs_acknowledgement", "ready"].includes(inspectionStatus(s, i))).length;
