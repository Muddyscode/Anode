// "Load sample data": one tank with three inspection points, graded live from the bundled sample
// photos by the same pipeline as a real capture, so the numbers on screen are real measurements.

import { analyse, decode } from "@/lib/pipeline";
import { putBlob } from "@/lib/store/db";
import { addInspection, createAsset, ensurePoint, type Answer, type Ctx, type State } from "@/lib/store/model";

const SAMPLES: { file: string; point: string; answers: [string, string | boolean | number][] }[] = [
  {
    file: "sample-light.jpg",
    point: "North shell, 1 m",
    answers: [["exposure", "Open to weather"], ["coating_condition", "Intact"], ["standing_water", false], ["crevice_present", false], ["years_since_coating", 6]],
  },
  {
    file: "sample-moderate.jpg",
    point: "Inlet nozzle flange",
    answers: [["exposure", "Splash or spray zone"], ["coating_condition", "Cracked or flaking"], ["crevice_present", true], ["dissimilar_metal_contact", false], ["years_since_coating", 9]],
  },
  {
    file: "sample-severe.jpg",
    point: "Base ring, east",
    answers: [["exposure", "Splash or spray zone"], ["coating_condition", "Missing"], ["standing_water", true], ["deposits_present", true], ["years_since_coating", 14]],
  },
];

export async function loadSampleData(update: <T>(f: (s: State, ctx: Ctx) => [State, T] | State) => T | undefined, existing: State) {
  let asset = existing.assets.find((a) => a.name === "Tank T-04 (sample)");
  if (!asset) {
    asset = update((s, ctx) =>
      createAsset(s, ctx, {
        name: "Tank T-04 (sample)",
        assetType: "tank",
        material: "carbon_steel",
        coatingStatus: "coated",
        environment: "atmospheric_marine",
        location: "Jetty 2 tank farm",
        isInsulated: false,
        isPressureContaining: false,
        failureCouldInjure: false,
      }),
    )!;
  }
  const a = asset;
  for (const sample of SAMPLES) {
    const blob = await (await fetch(`/samples/${sample.file}`)).blob();
    const decoded = await decode(blob);
    const point = update((s, ctx) => ensurePoint(s, ctx, a.id, sample.point))!;
    const answers: Answer[] = sample.answers.map(([questionKey, value]) => ({ answerId: crypto.randomUUID(), questionKey, value }));
    const result = await analyse(decoded, a, "rusting", answers, { useClaude: false });
    const photoId = crypto.randomUUID();
    await putBlob(`photo:${photoId}`, decoded.jpeg);
    update((s, ctx) =>
      addInspection(s, ctx, {
        assetId: a.id,
        pointId: point.id,
        photo: { id: photoId, widthPx: decoded.widthPx, heightPx: decoded.heightPx, scale: "ruler", mimeType: "image/jpeg" },
        defectType: "rusting",
        answers,
        ...result,
      }),
    );
  }
  return a.id;
}
