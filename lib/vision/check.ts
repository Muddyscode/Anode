// The gradeable-photo check (rule 1): focus, exposure, glare and a scale reference.
// Runs on a downscaled copy of the photo (longest side about 640 px).

import type { RgbaImage } from "./types";

export type ScaleReference = "anode_scale_card" | "ruler" | "tape_measure" | "none";
export type RejectionReason = "out_of_focus" | "uneven_lighting" | "glare" | "no_scale_reference";

export const CHECK_LIMITS = {
  /** Variance of the Laplacian of the grey image (0 to 255 scale). Below this, the photo is blurred. */
  focusMin: 12,
  /** Mean brightness (0 to 255). Outside this band the photo is too dark or washed out. */
  brightnessMin: 45,
  brightnessMax: 225,
  /** Share of near-white, unsaturated pixels. Above this, glare hides the surface. */
  glareMax: 0.06,
} as const;

export interface PhotoCheck {
  gradeable: boolean;
  reasons: RejectionReason[];
  focus: number;
  brightness: number;
  glare: number;
}

export function greyscale(img: RgbaImage): Float32Array {
  const out = new Float32Array(img.width * img.height);
  for (let i = 0, p = 0; i < out.length; i++, p += 4) {
    out[i] = 0.299 * img.data[p]! + 0.587 * img.data[p + 1]! + 0.114 * img.data[p + 2]!;
  }
  return out;
}

/** Variance of the 4-neighbour Laplacian: a standard focus measure. */
export function laplacianVariance(grey: Float32Array, width: number, height: number): number {
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const v = grey[i - 1]! + grey[i + 1]! + grey[i - width]! + grey[i + width]! - 4 * grey[i]!;
      sum += v;
      sumSq += v * v;
      n++;
    }
  }
  if (n === 0) return 0;
  const mean = sum / n;
  return sumSq / n - mean * mean;
}

export function checkPhoto(img: RgbaImage, scale: ScaleReference): PhotoCheck {
  const grey = greyscale(img);
  const focus = laplacianVariance(grey, img.width, img.height);
  let total = 0;
  let glarePixels = 0;
  for (let i = 0, p = 0; i < grey.length; i++, p += 4) {
    total += grey[i]!;
    const r = img.data[p]!;
    const g = img.data[p + 1]!;
    const b = img.data[p + 2]!;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max >= 247 && max - min <= 20) glarePixels++;
  }
  const brightness = grey.length ? total / grey.length : 0;
  const glare = grey.length ? glarePixels / grey.length : 0;

  const reasons: RejectionReason[] = [];
  if (focus < CHECK_LIMITS.focusMin) reasons.push("out_of_focus");
  if (brightness < CHECK_LIMITS.brightnessMin || brightness > CHECK_LIMITS.brightnessMax) reasons.push("uneven_lighting");
  if (glare > CHECK_LIMITS.glareMax) reasons.push("glare");
  if (scale === "none") reasons.push("no_scale_reference");
  return { gradeable: reasons.length === 0, reasons, focus, brightness, glare };
}

export const RETAKE_ADVICE: Record<RejectionReason, string> = {
  out_of_focus: "The photo is blurred. Hold steady, tap to focus on the rust, and retake.",
  uneven_lighting: "The light is too dim or too harsh. Shade the surface or add even light, and retake.",
  glare: "Glare hides the surface. Change your angle so no light reflects into the lens, and retake.",
  no_scale_reference: "No scale reference. Put the Anode scale card, a ruler or a tape measure in the frame, and retake.",
};
