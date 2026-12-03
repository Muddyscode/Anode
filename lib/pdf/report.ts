// The signed report as a PDF, built in the browser with pdf-lib and the brand fonts.
// Light-theme Galvanic Steel colours; one page per inspection; signature block on the last page.

import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage, type RGB } from "pdf-lib";
import { SEVERITY as SEV_UI } from "@/components/ds/severity";
import { colorOf } from "@/design/color";
import { STANDARD } from "@/lib/grading";
import { ESCALATION, DEFECT } from "@/lib/labels";
import { mechanismName, recommendationText } from "@/lib/library";
import type { Asset, Inspection, Point, Profile, Report } from "@/lib/store/model";
import { finalSeverity, finalSummary } from "@/lib/store/model";

const hex = (h: string): RGB => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const C = {
  ink: hex(colorOf("ink", "light")),
  muted: hex(colorOf("muted", "light")),
  line: hex(colorOf("line", "light")),
  panel: hex(colorOf("panel", "light")),
  cobalt: hex(colorOf("cobalt", "light")),
  white: rgb(1, 1, 1),
  sev: (s: "S1" | "S2" | "S3" | "S4") => hex(colorOf(`sev-${s.slice(1)}`, "light")),
  onSev: (s: "S1" | "S2" | "S3" | "S4") => hex(colorOf(`on-sev-${s.slice(1)}`, "light")),
};

const W = 595.28;
const H = 841.89;
const M = 48;

interface Fonts {
  sans: PDFFont;
  sansBold: PDFFont;
  sansSemi: PDFFont;
  mono: PDFFont;
  monoMed: PDFFont;
  monoBold: PDFFont;
}

export interface ReportData {
  report: Report;
  signer: Profile;
  signedAt: string;
  items: { inspection: Inspection; asset: Asset; point: Point; photo: Blob }[];
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > width && line) {
        out.push(line);
        line = word;
      } else line = next;
    }
    out.push(line);
  }
  return out;
}

class Cursor {
  y = H - M;
  /** Called when the next line would cross the footer; returns a fresh page. */
  onBreak: (() => PDFPage) | null = null;
  constructor(
    public page: PDFPage,
    public f: Fonts,
  ) {}
  text(t: string, o: { font?: PDFFont; size?: number; color?: RGB; x?: number; width?: number; gap?: number; track?: number } = {}) {
    const font = o.font ?? this.f.sans;
    const size = o.size ?? 10.5;
    const lh = size * 1.42;
    for (const l of wrap(t, font, size, o.width ?? W - 2 * M - (o.x ?? 0))) {
      if (this.y - lh < 60 && this.onBreak) {
        this.page = this.onBreak();
        this.y = H - 96;
      }
      this.y -= lh;
      this.page.drawText(l, { x: M + (o.x ?? 0), y: this.y + size * 0.28, size, font, color: o.color ?? C.ink });
    }
    this.y -= o.gap ?? 0;
  }
  label(t: string, gap = 6) {
    this.text(t.toUpperCase(), { font: this.f.monoMed, size: 7.5, color: C.muted, gap });
  }
  rule(gap = 14) {
    this.y -= gap / 2;
    this.page.drawLine({ start: { x: M, y: this.y }, end: { x: W - M, y: this.y }, thickness: 0.6, color: C.line });
    this.y -= gap / 2;
  }
}

function mark(page: PDFPage, x: number, y: number, s: number) {
  // The Anode mark (44 unit box): ring, stem, cobalt anode.
  const k = s / 44;
  page.drawCircle({ x: x + 19 * k, y: y + (44 - 19) * k, size: 13 * k, borderColor: C.ink, borderWidth: 4 * k });
  page.drawLine({ start: { x: x + 28.5 * k, y: y + (44 - 28.5) * k }, end: { x: x + 33 * k, y: y + (44 - 33) * k }, thickness: 3 * k, color: C.ink });
  page.drawRectangle({ x: x + 31 * k, y: y + (44 - 42) * k, width: 11 * k, height: 11 * k, color: C.cobalt });
}

function header(page: PDFPage, f: Fonts, report: Report, n: number, total: number) {
  page.drawRectangle({ x: 0, y: H - 64, width: W, height: 64, color: C.panel });
  page.drawLine({ start: { x: 0, y: H - 64 }, end: { x: W, y: H - 64 }, thickness: 0.6, color: C.line });
  mark(page, M, H - 50, 26);
  page.drawText("anode", { x: M + 34, y: H - 43, size: 17, font: f.sansBold, color: C.ink });
  const right = `${report.number}  ${n} / ${total}`;
  page.drawText(right, { x: W - M - f.mono.widthOfTextAtSize(right, 8.5), y: H - 40, size: 8.5, font: f.mono, color: C.muted });
  const foot = "SCREENING ONLY. REQUIRES INSPECTOR SIGN-OFF. NOT A CERTIFIED INSPECTION.";
  page.drawLine({ start: { x: M, y: 40 }, end: { x: W - M, y: 40 }, thickness: 0.6, color: C.line });
  page.drawText(foot, { x: M, y: 26, size: 7, font: f.monoMed, color: C.muted });
}

function severityBand(page: PDFPage, f: Fonts, s: "S1" | "S2" | "S3" | "S4", x: number, y: number, w: number) {
  const h = 30;
  const tip = 14;
  page.drawSvgPath(`M0 0 L${w - tip} 0 L${w} ${h / 2} L${w - tip} ${h} L0 ${h} Z`, { x, y: y + h, color: C.sev(s) });
  const on = C.onSev(s);
  page.drawText(s, { x: x + 10, y: y + 10.5, size: 11, font: f.monoBold, color: on });
  page.drawText(SEV_UI[s].name.toUpperCase(), { x: x + 36, y: y + 11, size: 9, font: f.monoMed, color: on });
  const action = SEV_UI[s].action;
  page.drawText(action, { x: x + w - tip - 8 - f.sansSemi.widthOfTextAtSize(action, 9), y: y + 11, size: 9, font: f.sansSemi, color: on });
}

function outlinePath(coords: number[][][][]): string {
  return coords.flatMap((poly) => poly.map((ring) => ring.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ") + " Z")).join(" ");
}

async function embedPhoto(doc: PDFDocument, blob: Blob): Promise<PDFImage> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return blob.type === "image/png" ? doc.embedPng(bytes) : doc.embedJpg(bytes);
}

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" });

export async function buildReportPdf(data: ReportData, fontBase = "/fonts"): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const load = async (n: string) => doc.embedFont(new Uint8Array(await (await fetch(`${fontBase}/${n}.ttf`)).arrayBuffer()), { subset: true });
  const f: Fonts = {
    sans: await load("SpaceGrotesk-Regular"),
    sansSemi: await load("SpaceGrotesk-SemiBold"),
    sansBold: await load("SpaceGrotesk-Bold"),
    mono: await load("JetBrainsMono-Regular"),
    monoMed: await load("JetBrainsMono-Medium"),
    monoBold: await load("JetBrainsMono-Bold"),
  };
  const { report, signer, signedAt, items } = data;
  doc.setTitle(`${report.number} ${report.title}`);
  doc.setAuthor(`${signer.name}, ${signer.qualification}`);
  doc.setSubject("Corrosion screening report. Screening only; requires inspector sign-off.");
  doc.setCreator("Anode");
  doc.setProducer("Anode");
  doc.setCreationDate(new Date(signedAt));
  doc.setModificationDate(new Date(signedAt));

  const headers: PDFPage[] = [];

  // Cover and summary.
  const cover = doc.addPage([W, H]);
  headers.push(cover);
  const c = new Cursor(cover, f);
  c.y = H - 110;
  c.label("Corrosion screening report");
  c.text(report.title, { font: f.sansBold, size: 26, gap: 6 });
  const assets = [...new Set(items.map((x) => x.asset.name))].join(", ");
  c.text(`${assets}. ${items.length} inspection point${items.length === 1 ? "" : "s"}, graded on ${STANDARD.code}:${STANDARD.edition}.`, { color: C.muted, size: 11.5, gap: 18 });
  c.rule(18);
  c.label("Findings", 10);
  for (const { inspection: i, point, asset } of items) {
    const s = finalSeverity(i);
    const top = c.y;
    c.page.drawRectangle({ x: M, y: top - 26, width: 5, height: 20, color: C.sev(s) });
    c.page.drawText(point.label, { x: M + 16, y: top - 15, size: 11, font: f.sansSemi, color: C.ink });
    c.page.drawText(asset.name, { x: M + 16, y: top - 27, size: 8.5, font: f.sans, color: C.muted });
    const r = `Ri ${i.grade.gradeValue}   ${i.measurement.percentAreaRusted.toFixed(2)}%   ${s} ${SEV_UI[s].name.toUpperCase()}`;
    c.page.drawText(r, { x: W - M - f.mono.widthOfTextAtSize(r, 9), y: top - 18, size: 9, font: f.mono, color: C.ink });
    c.y = top - 36;
    c.page.drawLine({ start: { x: M, y: c.y }, end: { x: W - M, y: c.y }, thickness: 0.4, color: C.line });
    c.y -= 6;
  }
  c.y -= 14;
  c.label("How to read this report");
  c.text(
    "A colour-baseline vision model measures the percent of area rusted. Plain, tested rules turn that into an ISO 4628-3 rusting grade (Ri 0 to 5) and Anode's action severity, S1 Cosmetic to S4 Critical. Low model confidence raises severity one step. Mechanisms and recommendations are drafted from a fixed library and reviewed by the inspector. Pit depth, wall loss and remaining life are never inferred from a photo.",
    { color: C.muted, size: 9.5 },
  );

  // One page per inspection.
  for (const { inspection: i, asset, point, photo } of items) {
    const page = doc.addPage([W, H]);
    headers.push(page);
    const k = new Cursor(page, f);
    k.onBreak = () => {
      const next = doc.addPage([W, H]);
      headers.push(next);
      next.drawText(`${point.label} (continued)`.toUpperCase(), { x: M, y: H - 92, size: 7.5, font: f.monoMed, color: C.muted });
      return next;
    };
    k.y = H - 96;
    k.label(`${asset.name} / ${DEFECT[i.defectType]}`);
    k.text(point.label, { font: f.sansBold, size: 20, gap: 12 });

    const img = await embedPhoto(doc, photo);
    const pw = W - 2 * M;
    const ph = Math.min(pw * (i.photo.heightPx / i.photo.widthPx), 260);
    const scale = Math.min(pw / i.photo.widthPx, ph / i.photo.heightPx);
    const iw = i.photo.widthPx * scale;
    const ih = i.photo.heightPx * scale;
    const ix = M;
    const iy = k.y - ih;
    page.drawImage(img, { x: ix, y: iy, width: iw, height: ih });
    const d = outlinePath(i.measurement.outline.coordinates);
    if (d) {
      page.drawSvgPath(d, { x: ix, y: iy + ih, scale, color: C.cobalt, opacity: 0.14, borderColor: C.white, borderWidth: 1.6 / scale });
    }
    // Blueprint corner marks.
    for (const [cx, cy, dx, dy] of [[ix + 6, iy + ih - 6, 1, -1], [ix + iw - 6, iy + ih - 6, -1, -1], [ix + 6, iy + 6, 1, 1], [ix + iw - 6, iy + 6, -1, 1]] as const) {
      page.drawLine({ start: { x: cx, y: cy }, end: { x: cx + 12 * dx, y: cy }, thickness: 1.4, color: C.white });
      page.drawLine({ start: { x: cx, y: cy }, end: { x: cx, y: cy + 12 * dy }, thickness: 1.4, color: C.white });
    }
    k.y = iy - 16;

    // Nameplate and severity.
    const s = finalSeverity(i);
    const top = k.y;
    page.drawRectangle({ x: M, y: top - 70, width: 150, height: 70, color: C.panel, borderColor: hex(colorOf("line-strong", "light")), borderWidth: 1 });
    page.drawText(STANDARD.code, { x: M + 12, y: top - 18, size: 7.5, font: f.monoMed, color: C.muted });
    page.drawText(`Ri ${i.grade.gradeValue}`, { x: M + 12, y: top - 46, size: 26, font: f.monoMed, color: C.ink });
    page.drawText(`${i.measurement.percentAreaRusted.toFixed(2)}% RUSTED`, { x: M + 12, y: top - 61, size: 8, font: f.mono, color: C.muted });
    severityBand(page, f, s, M + 166, top - 32, W - 2 * M - 166);
    page.drawText(`CONFIDENCE ${i.grade.confidence.toUpperCase()}   MODEL ${(i.measurement.modelConfidence * 100).toFixed(1)}%   RULES ${i.grade.gradingRulesVersion}`, {
      x: M + 166,
      y: top - 56,
      size: 7.5,
      font: f.mono,
      color: C.muted,
    });
    k.y = top - 88;
    if (i.grade.severityRaisedReason && s === i.grade.severity) k.text(i.grade.severityRaisedReason, { size: 9, color: C.muted, gap: 6 });
    if (s !== i.grade.severity) k.text(`Inspector changed severity from ${i.grade.severity} to ${s}: ${i.review?.reason ?? ""}`, { size: 9, color: C.muted, gap: 6 });

    k.label("Finding");
    k.text(finalSummary(i), { size: 10, gap: 10 });
    if (i.explanation.possibleStaining) k.text("Some marks may be staining rather than rust; confirm with a wipe and scrape test.", { size: 9, color: C.muted, gap: 8 });

    const colW = (W - 2 * M - 24) / 2;
    if (k.y < 300 && k.onBreak) {
      k.page = k.onBreak();
      k.y = H - 96;
    }
    const startY = k.y;
    k.label("Likely mechanisms");
    i.explanation.hypotheses.forEach((h, idx) => {
      k.text(`${idx + 1}  ${mechanismName(h.mechanismCode)}`, { font: f.sansSemi, size: 9.5, width: colW });
      k.text(h.visualEvidence, { size: 8.5, color: C.muted, x: 12, width: colW - 12, gap: 4 });
    });
    const leftEnd = k.y;
    k.y = startY;
    const x2 = colW + 24;
    k.text("NEXT STEPS", { font: f.monoMed, size: 7.5, color: C.muted, x: x2, gap: 6 });
    i.explanation.recommendationCodes.forEach((code, idx) => {
      k.text(`${String(idx + 1).padStart(2, "0")}  ${recommendationText(code)}`, { size: 8.5, x: x2, width: colW, gap: 3 });
    });
    k.y = Math.min(leftEnd, k.y) - 8;

    if (i.escalations.length) {
      k.label("Escalations");
      for (const e of i.escalations) {
        k.text(ESCALATION[e.reason].title, { font: f.sansSemi, size: 9.5 });
        k.text(`Acknowledged by ${e.acknowledgedBy ?? "-"}: ${e.note ?? "-"}`, { size: 8.5, color: C.muted, gap: 4 });
      }
    }
    if (i.review) {
      k.y -= 4;
      const verb = { accept: "Accepted", edit: "Edited", reject: "Rejected" }[i.review.decision];
      k.text(`${verb} by ${i.review.by}, ${when(i.review.at)}. Remaining life: needs thickness data.`, { size: 8.5, color: C.muted });
    }
  }

  // Signature block on the cover.
  const sy = 140;
  cover.drawRectangle({ x: M, y: sy - 80, width: W - 2 * M, height: 96, borderColor: C.line, borderWidth: 0.8 });
  cover.drawText("SIGNED", { x: M + 14, y: sy - 2, size: 7.5, font: f.monoMed, color: C.muted });
  cover.drawText(signer.name, { x: M + 14, y: sy - 24, size: 16, font: f.sansBold, color: C.ink });
  cover.drawText(signer.qualification, { x: M + 14, y: sy - 39, size: 9.5, font: f.sans, color: C.muted });
  cover.drawText(when(signedAt), { x: M + 14, y: sy - 54, size: 8.5, font: f.mono, color: C.ink });
  const stmt = wrap(
    "I have reviewed each finding in this report, including its photo, grade and escalations. It is a screening record, not a certified inspection, and does not declare any asset safe.",
    f.sans,
    8.5,
    W - 2 * M - 220,
  );
  stmt.forEach((l, idx) => cover.drawText(l, { x: M + 200, y: sy - 4 - idx * 12, size: 8.5, font: f.sans, color: C.muted }));
  if (report.replacesId) cover.drawText("This report replaces a voided report.", { x: M + 200, y: sy - 66, size: 8, font: f.sans, color: C.muted });

  headers.forEach((pg, idx) => header(pg, f, report, idx + 1, headers.length));
  return doc.save({ useObjectStreams: true });
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes as unknown as ArrayBuffer);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
