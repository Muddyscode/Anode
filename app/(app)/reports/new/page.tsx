"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ds";
import { Shell } from "@/components/app/Shell";
import { Thumb } from "@/components/app/Thumb";
import { ErrorLine, Field, LEAD, PageHead, SeverityTag, TextInput, fmtDay } from "@/components/app/ui";
import { useStore } from "@/lib/store/StoreProvider";
import { RuleError, createReport, finalSeverity, inspectionStatus } from "@/lib/store/model";

function NewReport() {
  const { state, update } = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const ready = state.inspections.filter((i) => inspectionStatus(state, i) === "ready");
  const pre = params.get("i");
  const replaces = params.get("replaces");
  const replaced = state.reports.find((r) => r.id === replaces);
  const [picked, setPicked] = useState<string[]>(replaced ? replaced.inspectionIds.filter((id) => ready.some((r) => r.id === id)) : pre ? [pre] : ready.map((r) => r.id));
  const firstAsset = state.assets.find((a) => a.id === ready.find((r) => picked.includes(r.id))?.assetId);
  const [title, setTitle] = useState(replaced ? replaced.title : firstAsset ? `${firstAsset.name.replace(" (sample)", "")} corrosion survey` : "Corrosion survey");
  const [error, setError] = useState("");

  return (
    <Shell breadcrumb={["Reports", "New report"]} current="reports">
      <PageHead title={replaced ? `Reissue ${replaced.number}` : "New report"} lead="Choose the reviewed findings to include. You sign the report on the next screen." />
      <form
        className="flex max-w-[760px] flex-col gap-8"
        onSubmit={(e) => {
          e.preventDefault();
          try {
            const r = update((s, ctx) => createReport(s, ctx, title, picked, replaced?.id ?? null));
            if (r) router.push(`/reports/${r.id}`);
          } catch (err) {
            setError(err instanceof RuleError ? err.message : "The report could not be created.");
          }
        }}
      >
        <Field label="Title" htmlFor="title">
          <TextInput id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        {ready.length === 0 ? (
          <p className={`m-0 ${LEAD} text-muted`}>No findings are ready. Review a finding and acknowledge its escalations first.</p>
        ) : (
          <fieldset className="m-0 flex flex-col border-0 p-0">
            <legend className="mb-3 p-0 text-title tracking-[-0.02em] text-ink">Findings</legend>
            {ready.map((i) => {
              const point = state.points.find((p) => p.id === i.pointId)?.label ?? "Point";
              const asset = state.assets.find((a) => a.id === i.assetId)?.name ?? "";
              const on = picked.includes(i.id);
              return (
                <label key={i.id} className="flex cursor-pointer items-center gap-4 border-t border-line py-4">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => setPicked(on ? picked.filter((x) => x !== i.id) : [...picked, i.id])}
                    className="size-5 shrink-0 accent-[var(--cobalt)]"
                  />
                  <Thumb photoId={i.photo.id} alt="" className="w-20" />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-[17px] leading-[22px] font-semibold text-ink">{point}</span>
                    <span className="text-[14px] leading-[20px] text-muted">{asset} · {fmtDay(i.createdAt)}</span>
                  </span>
                  <SeverityTag severity={finalSeverity(i)} />
                </label>
              );
            })}
          </fieldset>
        )}
        <ErrorLine>{error}</ErrorLine>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={picked.length === 0} {...(picked.length === 0 ? { disabledReason: "Choose at least one finding" } : {})}>
            Create report
          </Button>
          <Button variant="secondary" onClick={() => router.back()}>Cancel</Button>
        </div>
      </form>
    </Shell>
  );
}

export default function Page() {
  return (
    <Suspense>
      <NewReport />
    </Suspense>
  );
}
