// Measures the bundled photos with the colour baseline and writes lib/vision/samples.json, which the
// landing and methods pages show. The three synthetic samples are test fixtures; the three real
// photos are what visitors see. Run: npx vite-node -c vitest.config.ts scripts/samples/measure-samples.ts
import { readFileSync, writeFileSync } from "node:fs";
import { gradeMeasurement } from "@/lib/grading";
import { measure } from "@/lib/vision/measure";

const PHOTOS: [name: string, src: string, w: number, h: number, aw: number, ah: number][] = [
  ["sample-light", "/samples/sample-light.jpg", 1280, 960, 400, 300],
  ["sample-moderate", "/samples/sample-moderate.jpg", 1280, 960, 400, 300],
  ["sample-severe", "/samples/sample-severe.jpg", 1280, 960, 400, 300],
  ["paint-loss", "/photos/paint-loss.jpg", 960, 640, 400, 267],
  ["roller-shutter", "/photos/roller-shutter.jpg", 960, 443, 400, 185],
  ["standpipe", "/photos/standpipe.jpg", 500, 667, 300, 400],
];

const out: Record<string, unknown> = {};
for (const [name, src, w, h, aw, ah] of PHOTOS) {
  const data = new Uint8Array(readFileSync(`lib/vision/fixtures/${name}.rgba`));
  const m = measure({ width: aw, height: ah, data }, w, h);
  const g = gradeMeasurement({ percentAreaRusted: m.percentAreaRusted, modelConfidence: m.modelConfidence, defectType: "rusting" });
  out[name] = { src, widthPx: w, heightPx: h, ...m, gradeValue: g.gradeValue, severity: g.severity, confidence: g.confidence };
  console.log(name, m.percentAreaRusted, m.modelConfidence, g.gradeValue, g.severity, g.confidence, m.outline.coordinates.length);
}
writeFileSync("lib/vision/samples.json", JSON.stringify(out) + "\n");
