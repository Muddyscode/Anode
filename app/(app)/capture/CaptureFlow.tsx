"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, PhotoFrame } from "@/components/ds";
import { Shell } from "@/components/app/Shell";
import { Choice, ErrorLine, Field, LEAD, LinkButton, PageHead, Select, TextInput, YesNo } from "@/components/app/ui";
import { DEFECT, SCALE } from "@/lib/labels";
import { QUESTIONS } from "@/lib/library";
import { analyse, check, decode, type Decoded } from "@/lib/pipeline";
import { putBlob } from "@/lib/store/db";
import { useStore } from "@/lib/store/StoreProvider";
import { RuleError, addInspection, ensurePoint, type Answer, type DefectType, type ScaleReference } from "@/lib/store/model";
import { RETAKE_ADVICE, type PhotoCheck } from "@/lib/vision/check";
import { measure } from "@/lib/vision/measure";

const STEPS = ["Where", "Photo", "Context", "Grade"] as const;
const SAMPLE_PHOTOS = [
  { file: "sample-light.jpg", label: "Light rust" },
  { file: "sample-moderate.jpg", label: "Moderate rust" },
  { file: "sample-severe.jpg", label: "Severe rust" },
];
const PULSE_MS = 2400;

function StepRail({ step }: { step: number }) {
  return (
    <ol className="m-0 grid list-none grid-cols-4 gap-2 p-0" aria-label="Steps">
      {STEPS.map((s, i) => {
        const n = i + 1;
        const state = n < step ? "done" : n === step ? "current" : "next";
        return (
          <li key={s} aria-current={state === "current" ? "step" : undefined} className="flex flex-col gap-2">
            <span className={`h-[3px] rounded-sm ${state === "next" ? "bg-line" : "bg-cobalt"}`} />
            <span className={`font-mono text-label uppercase ${state === "current" ? "text-ink" : "text-muted"}`}>
              {String(n).padStart(2, "0")} {s}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function CaptureFlow() {
  const { state, update } = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState(1);
  const [assetId, setAssetId] = useState<string>(params.get("asset") ?? state.assets[0]?.id ?? "");
  const [pointLabel, setPointLabel] = useState("");
  const [scale, setScale] = useState<ScaleReference | null>(null);
  const [defectType, setDefectType] = useState<DefectType>("rusting");
  const [photo, setPhoto] = useState<{ decoded: Decoded; url: string; name: string } | null>(null);
  const [checked, setChecked] = useState<PhotoCheck | null>(null);
  const [answers, setAnswers] = useState<Record<string, string | number | boolean>>({});
  const [phase, setPhase] = useState<"idle" | "measuring">("idle");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!assetId && state.assets[0]) setAssetId(state.assets[0].id);
  }, [assetId, state.assets]);

  const asset = state.assets.find((a) => a.id === assetId);
  const points = state.points.filter((p) => p.assetId === assetId);

  useEffect(() => {
    if (photo && scale) setChecked(check(photo.decoded, scale));
    else setChecked(null);
  }, [photo, scale]);

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  const preview = useMemo(() => (phase === "measuring" && photo ? measure(photo.decoded.pixels, photo.decoded.widthPx, photo.decoded.heightPx) : null), [phase, photo]);

  async function choose(blob: Blob, name: string) {
    setError("");
    try {
      const decoded = await decode(blob);
      setPhoto({ decoded, url: URL.createObjectURL(decoded.jpeg), name });
    } catch {
      setError("That file could not be read as a photo. Try a JPEG or PNG.");
    }
  }

  async function sample(file: string) {
    setScale((s) => s ?? "ruler");
    await choose(await (await fetch(`/samples/${file}`)).blob(), file);
  }

  function retake() {
    setPhoto(null);
    setChecked(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function grade() {
    if (!asset || !photo) return;
    setError("");
    setPhase("measuring");
    const started = performance.now();
    try {
      const list: Answer[] = Object.entries(answers)
        .filter(([, v]) => v !== "" && !(typeof v === "number" && Number.isNaN(v)))
        .map(([questionKey, value]) => ({ answerId: crypto.randomUUID(), questionKey, value }));
      const result = await analyse(photo.decoded, asset, defectType, list);
      const wait = PULSE_MS - (performance.now() - started);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      const photoId = crypto.randomUUID();
      await putBlob(`photo:${photoId}`, photo.decoded.jpeg);
      const point = update((s, ctx) => ensurePoint(s, ctx, asset.id, pointLabel))!;
      const inspection = update((s, ctx) =>
        addInspection(s, ctx, {
          assetId: asset.id,
          pointId: point.id,
          photo: { id: photoId, widthPx: photo.decoded.widthPx, heightPx: photo.decoded.heightPx, scale: scale!, mimeType: "image/jpeg" },
          defectType,
          answers: list,
          ...result,
        }),
      )!;
      router.push(`/inspections/${inspection.id}?fresh=1`);
    } catch (e) {
      setPhase("idle");
      setError(e instanceof RuleError ? e.message : "Grading failed. Your photo is still here; try again.");
    }
  }

  if (state.assets.length === 0) {
    return (
      <Shell breadcrumb={["New inspection"]} current="capture">
        <PageHead title="Add an asset first" />
        <p className={`m-0 max-w-[560px] ${LEAD} text-muted`}>Every inspection belongs to an asset, so its points keep their history and its safety flags decide escalations.</p>
        <div className="flex flex-wrap gap-3">
          <LinkButton href="/assets/new">Add an asset</LinkButton>
          <LinkButton href="/assets" variant="secondary">Load sample data</LinkButton>
        </div>
      </Shell>
    );
  }

  const rejected = checked && !checked.gradeable;
  const firstReason = checked?.reasons[0];

  return (
    <Shell breadcrumb={[asset?.name ?? "Assets", "New inspection"]} current="capture">
      <PageHead title={["Where are you?", "Photograph the rust", "What can you see around it?", "Grading"][step - 1]!} />
      <StepRail step={step} />

      {step === 1 && (
        <form
          className="ds-enter flex max-w-[640px] flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (!pointLabel.trim()) return setError("Name the inspection point so it can be found again next time.");
            setError("");
            setStep(2);
          }}
        >
          <Field label="Asset" htmlFor="asset">
            <Select id="asset" value={assetId} onChange={(e) => setAssetId(e.target.value)}>
              {state.assets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
          </Field>
          <Field label="Inspection point" htmlFor="point" hint="The exact spot, so the next inspection compares like with like. For example North shell, 1 m.">
            <TextInput id="point" list="points" value={pointLabel} onChange={(e) => setPointLabel(e.target.value)} autoComplete="off" />
            <datalist id="points">{points.map((p) => <option key={p.id} value={p.label} />)}</datalist>
          </Field>
          {points.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {points.map((p) => (
                <button key={p.id} type="button" onClick={() => setPointLabel(p.label)} className="ds-press min-h-9 rounded-sm border border-line px-3 font-mono text-[11px] tracking-[0.08em] text-muted uppercase">
                  {p.label}
                </button>
              ))}
            </div>
          )}
          <ErrorLine>{error}</ErrorLine>
          <div><Button type="submit">Continue</Button></div>
        </form>
      )}

      {step === 2 && (
        <div className="ds-enter grid gap-8 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            {photo ? (
              <PhotoFrame
                src={photo.url}
                alt={`Photo of ${pointLabel}`}
                widthPx={photo.decoded.widthPx}
                heightPx={photo.decoded.heightPx}
                state={rejected ? "rejected" : "measured"}
                caption={`${pointLabel} / ${checked ? (checked.gradeable ? "Gradeable" : "Retake") : "Choose a scale"}`}
                {...(scale && scale !== "none" ? { scaleLabel: SCALE[scale].toUpperCase() } : {})}
                {...(rejected && firstReason ? { rejectionReason: RETAKE_ADVICE[firstReason] } : {})}
                onRetake={retake}
              />
            ) : (
              <label
                htmlFor="photo"
                className="ds-grain relative flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-4 rounded-md border-[1.5px] border-line-strong p-6 text-center"
              >
                <span aria-hidden="true" className="absolute top-3 left-3 size-[18px] border-t-2 border-l-2 border-line-strong" />
                <span aria-hidden="true" className="absolute top-3 right-3 size-[18px] border-t-2 border-r-2 border-line-strong" />
                <span aria-hidden="true" className="absolute bottom-3 left-3 size-[18px] border-b-2 border-l-2 border-line-strong" />
                <span aria-hidden="true" className="absolute right-3 bottom-3 size-[18px] border-r-2 border-b-2 border-line-strong" />
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="1.5" aria-hidden="true">
                  <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
                <span className="text-title text-ink">Take or choose a photo</span>
                <span className="max-w-[340px] text-body text-muted">Square on to the surface, in even light, with the scale reference flat in the frame.</span>
              </label>
            )}
            <input
              ref={fileRef}
              id="photo"
              aria-label="Take or choose a photo"
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void choose(f, f.name);
              }}
            />
            {!photo && (
              <div className="flex flex-col gap-2">
                <p className="m-0 text-body text-muted">No rust to hand? Try a sample.</p>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_PHOTOS.map((s) => (
                    <Button key={s.file} variant="secondary" onClick={() => void sample(s.file)}>
                      {s.label}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            <ErrorLine>{error}</ErrorLine>
          </div>

          <div className="flex flex-col gap-6">
            <Choice
              label="Scale reference in the photo"
              value={scale}
              options={(Object.keys(SCALE) as ScaleReference[]).map((k) => ({ value: k, label: SCALE[k] }))}
              onChange={setScale}
            />
            <p className="m-0 border-l-2 border-line-strong pl-3 text-[13px] leading-[18px] text-muted">
              Coins are not accepted: their size varies by country. Without a scale reference a photo cannot be graded.
            </p>
            <Choice
              label="What does it look like?"
              value={defectType}
              options={(["rusting", "pitting", "coating_breakdown", "suspected_cracking"] as DefectType[]).map((k) => ({ value: k, label: DEFECT[k] }))}
              onChange={setDefectType}
            />
            {checked?.gradeable && (
              <dl className="m-0 grid grid-cols-3 gap-3 rounded-md border border-line bg-surface p-4">
                <div className="flex flex-col gap-1"><dt className="font-mono text-label text-muted uppercase">Focus</dt><dd className="m-0 font-mono text-readout text-ink">Sharp</dd></div>
                <div className="flex flex-col gap-1"><dt className="font-mono text-label text-muted uppercase">Light</dt><dd className="m-0 font-mono text-readout text-ink">Even</dd></div>
                <div className="flex flex-col gap-1"><dt className="font-mono text-label text-muted uppercase">Glare</dt><dd className="m-0 font-mono text-readout text-ink">None</dd></div>
              </dl>
            )}
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={() => setStep(3)}
                disabled={!checked?.gradeable}
                {...(!photo ? { disabledReason: "Add a photo to continue" } : !scale ? { disabledReason: "Choose the scale reference" } : {})}
              >
                Continue
              </Button>
              <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="ds-enter flex max-w-[720px] flex-col gap-7">
          <p className={`m-0 ${LEAD} text-muted`}>
            Optional, but each answer you give can be cited as evidence for a mechanism. Skip anything you cannot see.
          </p>
          {QUESTIONS.map((q) => {
            const v = answers[q.key];
            if (q.answerType === "boolean")
              return <YesNo key={q.key} label={q.prompt} value={typeof v === "boolean" ? v : null} onChange={(x) => setAnswers({ ...answers, [q.key]: x })} />;
            if (q.answerType === "single_choice")
              return (
                <Choice
                  key={q.key}
                  label={q.prompt}
                  value={typeof v === "string" ? v : null}
                  options={q.options.map((o) => ({ value: o, label: o }))}
                  onChange={(x) => setAnswers({ ...answers, [q.key]: x })}
                />
              );
            return (
              <Field key={q.key} label={q.prompt} htmlFor={q.key}>
                <div className="max-w-[160px]">
                  <TextInput
                    id={q.key}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100}
                    value={typeof v === "number" ? v : ""}
                    onChange={(e) => {
                      const next = { ...answers };
                      if (e.target.value === "") delete next[q.key];
                      else next[q.key] = Number(e.target.value);
                      setAnswers(next);
                    }}
                  />
                </div>
              </Field>
            );
          })}
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => { setStep(4); void grade(); }}>Grade photo</Button>
            <Button variant="secondary" onClick={() => setStep(2)}>Back</Button>
          </div>
        </div>
      )}

      {step === 4 && photo && (
        <div className="ds-enter grid gap-8 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <PhotoFrame
            src={photo.url}
            alt={`Photo of ${pointLabel}, being measured`}
            widthPx={photo.decoded.widthPx}
            heightPx={photo.decoded.heightPx}
            {...(preview ? { outline: preview.outline.coordinates } : {})}
            state="measuring"
            caption={`${pointLabel} / Measuring`}
            {...(scale && scale !== "none" ? { scaleLabel: SCALE[scale].toUpperCase() } : {})}
          />
          <div className="flex flex-col gap-5" aria-live="polite">
            {phase === "measuring" ? (
              <>
                <ol className="m-0 flex list-none flex-col gap-4 p-0">
                  {["Outlining the corroded area", "Grading on ISO 4628-3 by rule", "Ranking likely mechanisms"].map((t, i) => (
                    <li key={t} className="flex items-center gap-3">
                      <span className="font-mono text-label text-muted">{String(i + 1).padStart(2, "0")}</span>
                      <span className="text-body text-ink">{t}</span>
                    </li>
                  ))}
                </ol>
                <p className="m-0 text-[13px] leading-[18px] text-muted">The grade comes from plain, tested rules. The AI explains; it cannot change a grade.</p>
              </>
            ) : (
              <>
                <ErrorLine>{error}</ErrorLine>
                <div className="flex flex-wrap gap-3">
                  <Button onClick={() => void grade()}>Try again</Button>
                  <Button variant="secondary" onClick={() => setStep(3)}>Back</Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </Shell>
  );
}
