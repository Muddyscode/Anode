// The in-browser colour baseline ("anode-colour-baseline"): a transparent stand-in for the
// trained U-Net (model/) until it is deployed. It scores each pixel for rust colour on painted
// steel, cleans the mask, and returns the same measurement shape as the model server.

import { outlinePolygons } from "./contour";
import type { RgbaImage } from "./types";

export const BASELINE = { modelName: "anode-colour-baseline", modelVersion: "0.1" } as const;

/** Rust likelihood of one pixel, 0 to 1: red-dominant, orange-to-brown hue, saturated, not black or white. */
export function rustScore(r: number, g: number, b: number): number {
  if (r <= g || r <= b) return 0;
  const max = r;
  const min = Math.min(g, b);
  const v = max / 255;
  const s = (max - min) / max;
  const hue = (60 * (g - b)) / (max - min); // 0..60 when r is the maximum and g >= b
  if (hue < -8 || hue > 52) return 0;
  const hueW = hue <= 40 ? 1 : 1 - (hue - 40) / 12;
  const satW = Math.min(1, Math.max(0, (s - 0.22) / 0.28));
  const valW = v < 0.1 ? 0 : v < 0.18 ? (v - 0.1) / 0.08 : v > 0.97 ? 0 : 1;
  return hueW * satW * valW;
}

function morph(mask: Uint8Array, w: number, h: number, keep: (count: number) => boolean): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(mask.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < w && ny < h && mask[ny * w + nx]) count++;
        }
      }
      out[y * w + x] = keep(count) ? 1 : 0;
    }
  }
  return out;
}

export interface Measurement {
  modelName: string;
  modelVersion: string;
  percentAreaRusted: number;
  modelConfidence: number;
  outline: { type: "MultiPolygon"; coordinates: number[][][][] };
}

/**
 * Measures a (downscaled) photo. widthPx/heightPx are the original photo's size, so the outline
 * is in the original's pixel coordinates.
 */
export function measure(img: RgbaImage, widthPx: number, heightPx: number): Measurement {
  const { width: w, height: h, data } = img;
  const prob = new Float32Array(w * h);
  for (let i = 0, p = 0; i < prob.length; i++, p += 4) prob[i] = rustScore(data[p]!, data[p + 1]!, data[p + 2]!);
  let mask: Uint8Array<ArrayBuffer> = new Uint8Array(w * h);
  for (let i = 0; i < prob.length; i++) mask[i] = prob[i]! >= 0.5 ? 1 : 0;
  // Open (remove specks), then close (fill pinholes).
  mask = morph(mask, w, h, (c) => c >= 4);
  mask = morph(mask, w, h, (c) => c >= 5);

  let rust = 0;
  let certaintySum = 0;
  let region = 0;
  for (let i = 0; i < mask.length; i++) {
    if (mask[i]) rust++;
    if (mask[i] || prob[i]! > 0.2) {
      certaintySum += Math.max(prob[i]!, 1 - prob[i]!);
      region++;
    }
  }
  if (region === 0) {
    for (let i = 0; i < prob.length; i++) certaintySum += 1 - prob[i]!;
    region = prob.length;
  }
  return {
    ...BASELINE,
    percentAreaRusted: Math.round((10000 * rust) / mask.length) / 100,
    modelConfidence: Math.round((1000 * certaintySum) / region) / 1000,
    outline: { type: "MultiPolygon", coordinates: outlinePolygons(mask, w, h, widthPx / w, heightPx / h) },
  };
}
