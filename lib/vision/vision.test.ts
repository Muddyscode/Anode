import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MeasureResponse } from "@/contracts/findings";
import { riFromPercent } from "@/lib/grading";
import { CHECK_LIMITS, checkPhoto, laplacianVariance } from "./check";
import { label, outlinePolygons, simplify, traceBoundary } from "./contour";
import { measure, rustScore } from "./measure";

const FIX = join(__dirname, "fixtures");
const truth: Record<string, number> = JSON.parse(readFileSync(join(FIX, "truth.json"), "utf8"));
const sample = (name: string) => ({ width: 400, height: 300, data: new Uint8Array(readFileSync(join(FIX, `${name}.rgba`))) });

function flat(w: number, h: number, rgb: [number, number, number]) {
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([...rgb, 255], i * 4);
  return { width: w, height: h, data };
}

describe("rustScore", () => {
  it.each([
    [[168, 88, 42], 1],
    [[122, 58, 28], 1],
  ])("rust tones score high %j", (rgb, min) => {
    expect(rustScore(...(rgb as [number, number, number]))).toBeGreaterThanOrEqual(min * 0.99);
  });
  it.each([
    [122, 136, 148], // blue-grey paint
    [200, 200, 200], // grey
    [20, 10, 8], // near black
    [40, 160, 60], // green
    [35, 80, 230], // cobalt
  ])("non-rust scores zero %i %i %i", (r, g, b) => {
    expect(rustScore(r, g, b)).toBe(0);
  });
});

describe("measure: colour baseline on the labelled samples", () => {
  for (const [name, truePct] of Object.entries(truth)) {
    it(`${name}: within 1.5 points of the true ${truePct}% and the same Ri`, () => {
      const m = measure(sample(name), 1280, 960);
      expect(Math.abs(m.percentAreaRusted - truePct)).toBeLessThan(1.5);
      expect(riFromPercent(m.percentAreaRusted)).toBe(riFromPercent(truePct));
      expect(MeasureResponse.safeParse(m).success).toBe(true);
      expect(m.outline.coordinates.length).toBeGreaterThan(0);
    });
  }

  it("clean paint measures 0% with high confidence", () => {
    const m = measure(flat(80, 60, [122, 136, 148]), 800, 600);
    expect(m.percentAreaRusted).toBe(0);
    expect(m.modelConfidence).toBeGreaterThan(0.95);
    expect(m.outline.coordinates).toEqual([]);
  });
});

describe("checkPhoto", () => {
  it("passes a sharp, well-lit sample with a ruler", () => {
    const c = checkPhoto(sample("sample-moderate"), "ruler");
    expect(c.reasons).toEqual([]);
    expect(c.gradeable).toBe(true);
  });
  it("rejects a featureless (blurred) frame, darkness, glare and a missing scale", () => {
    expect(checkPhoto(flat(60, 40, [120, 130, 140]), "ruler").reasons).toContain("out_of_focus");
    expect(checkPhoto(flat(60, 40, [10, 12, 14]), "ruler").reasons).toContain("uneven_lighting");
    expect(checkPhoto(flat(60, 40, [252, 252, 252]), "ruler").reasons).toEqual(expect.arrayContaining(["glare", "uneven_lighting"]));
    expect(checkPhoto(sample("sample-light"), "none").reasons).toEqual(["no_scale_reference"]);
  });
  it("focus is the Laplacian variance", () => {
    const g = new Float32Array([0, 0, 0, 0, 255, 0, 0, 0, 0]);
    expect(laplacianVariance(g, 3, 3)).toBe(0); // one interior pixel: variance of one value
    expect(CHECK_LIMITS.focusMin).toBeGreaterThan(0);
  });
});

describe("contours", () => {
  it("labels separate patches", () => {
    const m = new Uint8Array([1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1]);
    const { sizes } = label(m, 4, 3);
    expect(sizes.slice(1).sort()).toEqual([1, 4]);
  });
  it("traces a square's boundary and simplifies it to its corners", () => {
    const w = 10;
    const m = new Uint8Array(w * w);
    for (let y = 2; y < 7; y++) for (let x = 3; x < 8; x++) m[y * w + x] = 1;
    const { labels } = label(m, w, w);
    const b = traceBoundary(labels, w, w, 1, 2 * w + 3);
    expect(b.length).toBe(16);
    const poly = outlinePolygons(m, w, w, 2, 2)[0]![0]!;
    expect(poly[0]).toEqual(poly[poly.length - 1]);
    expect(poly.length).toBeGreaterThanOrEqual(5);
    for (const [x, y] of poly) {
      expect(x).toBeGreaterThanOrEqual(7);
      expect(x).toBeLessThanOrEqual(15);
      expect(y).toBeGreaterThanOrEqual(5);
      expect(y).toBeLessThanOrEqual(13);
    }
  });
  it("simplify keeps end points", () => {
    expect(simplify([[0, 0], [1, 0.01], [2, 0]], 0.5)).toEqual([[0, 0], [2, 0]]);
  });
});
