// Capture to draft finding, in the browser: check, measure, grade, explain (P-AI split).

import type { z } from "zod";
import { ExplainInput, ExplainOutput } from "@/contracts/findings";
import { explainByRules, recommendationsAllowedAt } from "@/lib/explain/rules";
import { gradeMeasurement, requiredEscalations } from "@/lib/grading";
import { MECHANISMS, QUESTIONS } from "@/lib/library";
import type { Answer, Asset, DefectType, EscalationState, Inspection, ScaleReference } from "@/lib/store/model";
import { checkPhoto, type PhotoCheck } from "@/lib/vision/check";
import { measure, type Measurement } from "@/lib/vision/measure";

export const ANALYSIS_SIDE = 400;

export interface Decoded {
  widthPx: number;
  heightPx: number;
  pixels: ImageData;
  /** A JPEG at most 1280 px on its longest side, for Claude and the PDF. */
  jpeg: Blob;
}

async function toCanvas(bitmap: ImageBitmap, longest: number) {
  const k = Math.min(1, longest / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * k));
  const h = Math.max(1, Math.round(bitmap.height * k));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high";
  g.drawImage(bitmap, 0, 0, w, h);
  return { canvas, g, w, h };
}

export async function decode(file: Blob): Promise<Decoded> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const small = await toCanvas(bitmap, ANALYSIS_SIDE);
  const pixels = small.g.getImageData(0, 0, small.w, small.h);
  const large = await toCanvas(bitmap, 1280);
  const jpeg = await new Promise<Blob>((resolve, reject) =>
    large.canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not encode the photo."))), "image/jpeg", 0.86),
  );
  const out = { widthPx: large.w, heightPx: large.h, pixels, jpeg };
  bitmap.close();
  return out;
}

export const check = (d: Decoded, scale: ScaleReference): PhotoCheck => checkPhoto(d.pixels, scale);

async function base64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export interface Analysis {
  measurement: Measurement;
  grade: Inspection["grade"];
  explanation: Inspection["explanation"];
  escalations: EscalationState[];
}

export async function analyse(
  d: Decoded,
  asset: Asset,
  defectType: DefectType,
  answers: Answer[],
  opts: { useClaude: boolean } = { useClaude: true },
): Promise<Analysis> {
  const measurement = measure(d.pixels, d.widthPx, d.heightPx);
  const grade = gradeMeasurement({ percentAreaRusted: measurement.percentAreaRusted, modelConfidence: measurement.modelConfidence, defectType });
  const input: z.infer<typeof ExplainInput> = ExplainInput.parse({
    grade: { gradeValue: grade.gradeValue, severity: grade.severity, confidence: grade.confidence },
    measurement: { percentAreaRusted: measurement.percentAreaRusted, modelConfidence: measurement.modelConfidence },
    asset: {
      assetType: asset.assetType,
      material: asset.material,
      coatingStatus: asset.coatingStatus,
      environment: asset.environment,
      isInsulated: asset.isInsulated,
    },
    answers: answers.map((a) => ({
      answerId: a.answerId,
      questionKey: a.questionKey,
      prompt: QUESTIONS.find((q) => q.key === a.questionKey)?.prompt ?? a.questionKey,
      value: a.value,
    })),
    allowedMechanisms: MECHANISMS.map((m) => ({ code: m.code, name: m.name, possibilityOnly: m.possibilityOnly })),
    allowedRecommendations: recommendationsAllowedAt(grade.severity).map((r) => ({ code: r.code, text: r.text })),
  });

  let explanation: Inspection["explanation"] = { ...explainByRules(input, defectType), source: "rules", model: null };
  if (opts.useClaude) {
    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ input, image: { mediaType: "image/jpeg", data: await base64(d.jpeg) } }),
      });
      if (res.ok) {
        const json = (await res.json()) as { output: unknown; model: string };
        const parsed = ExplainOutput.safeParse(json.output);
        if (parsed.success) explanation = { ...parsed.data, source: "claude", model: json.model };
      }
    } catch {
      // Offline or not configured: keep the rule-based draft.
    }
  }

  const reasons = new Set(
    requiredEscalations({
      severity: grade.severity,
      defectType,
      asset,
      rankedMechanisms: explanation.hypotheses.map((h) => h.mechanismCode),
    }),
  );
  for (const e of explanation.additionalEscalations) reasons.add(e);
  const escalations: EscalationState[] = [...reasons].map((reason) => ({
    reason,
    source: explanation.additionalEscalations.includes(reason as "suspected_cracking") ? "explain_step" : "grading_rules",
    acknowledgedAt: null,
    acknowledgedBy: null,
    note: null,
  }));
  return { measurement, grade, explanation, escalations };
}
