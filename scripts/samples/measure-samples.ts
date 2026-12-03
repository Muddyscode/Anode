// Measures the three sample photos with the colour baseline and writes lib/vision/samples.json,
// which the landing page shows. Run: npx vite-node scripts/samples/measure-samples.ts
import { readFileSync, writeFileSync } from "node:fs";
import { gradeMeasurement } from "@/lib/grading";
import { measure } from "@/lib/vision/measure";

const out: Record<string, unknown> = {};
for (const name of ["sample-light", "sample-moderate", "sample-severe"]) {
  const data = new Uint8Array(readFileSync(`lib/vision/fixtures/${name}.rgba`));
  const m = measure({ width: 400, height: 300, data }, 1280, 960);
  const g = gradeMeasurement({ percentAreaRusted: m.percentAreaRusted, modelConfidence: m.modelConfidence, defectType: "rusting" });
  out[name] = { src: `/samples/${name}.jpg`, widthPx: 1280, heightPx: 960, ...m, gradeValue: g.gradeValue, severity: g.severity, confidence: g.confidence };
  console.log(name, m.percentAreaRusted, g.gradeValue, g.severity, g.confidence);
}
writeFileSync("lib/vision/samples.json", JSON.stringify(out) + "\n");
