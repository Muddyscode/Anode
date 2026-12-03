"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ds";
import { Shell } from "@/components/app/Shell";
import { ErrorLine, LEAD, Label, LinkButton, PageHead, Panel, SeverityTag, StatusTag } from "@/components/app/ui";
import { ASSET_TYPE, ENVIRONMENT } from "@/lib/labels";
import { loadSampleData } from "@/lib/samples";
import { useStore } from "@/lib/store/StoreProvider";
import { finalSeverity, inspectionStatus, latestByPoint, worstSeverity } from "@/lib/store/model";

function Assets() {
  const { state, update } = useStore();
  const router = useRouter();
  const q = (useSearchParams().get("q") ?? "").toLowerCase();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const assets = state.assets.filter(
    (a) =>
      !q ||
      a.name.toLowerCase().includes(q) ||
      a.location.toLowerCase().includes(q) ||
      state.points.some((p) => p.assetId === a.id && p.label.toLowerCase().includes(q)),
  );

  async function sample() {
    setLoading(true);
    setError("");
    try {
      const id = await loadSampleData(update, state);
      router.push(`/assets/${id}`);
    } catch {
      setError("The sample photos could not be loaded. Check your connection and try again.");
      setLoading(false);
    }
  }

  return (
    <>
      <PageHead title="Assets">
        {state.assets.length > 0 && <LinkButton href="/assets/new" variant="secondary">Add an asset</LinkButton>}
      </PageHead>

      {q && (
        <div className="flex items-center gap-3">
          <Label>
            {assets.length} result{assets.length === 1 ? "" : "s"} for “{q}”
          </Label>
          <Link href="/assets" className="text-[14px] text-link">Clear</Link>
        </div>
      )}

      {state.assets.length === 0 ? (
        <Panel grain className="relative flex flex-col gap-6 overflow-hidden p-6 md:p-10">
          <div className="flex max-w-[560px] flex-col gap-3">
            <h2 className="m-0 text-[28px] leading-[32px] font-bold tracking-[-0.03em] text-ink">Start with the asset you are standing in front of.</h2>
            <p className={`m-0 ${LEAD} text-muted`}>
              An asset is a tank, pipe run, beam or hull plate. Each one holds inspection points, so the same spot can be
              photographed and compared over time. Everything stays on this device.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <LinkButton href="/assets/new">Add an asset</LinkButton>
            <Button variant="secondary" onClick={sample} disabled={loading}>
              {loading ? "Grading sample photos" : "Load sample data"}
            </Button>
          </div>
          <ErrorLine>{error}</ErrorLine>
        </Panel>
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
          {assets.map((a) => {
            const latest = [...latestByPoint(state, a.id).values()];
            const worst = worstSeverity(latest.filter((i) => inspectionStatus(state, i) !== "rejected").map(finalSeverity));
            const open = latest.filter((i) => ["needs_review", "needs_acknowledgement"].includes(inspectionStatus(state, i))).length;
            const points = state.points.filter((p) => p.assetId === a.id).length;
            return (
              <li key={a.id}>
                <Link
                  href={`/assets/${a.id}`}
                  className="group flex h-full flex-col gap-4 rounded-md border border-line bg-surface p-5 text-ink no-underline transition-colors hover:border-line-strong"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="text-title text-ink">{a.name}</span>
                      <span className="text-[14px] leading-[20px] text-muted">
                        {ASSET_TYPE[a.assetType]} · {ENVIRONMENT[a.environment]}
                        {a.location ? ` · ${a.location}` : ""}
                      </span>
                    </div>
                    {open > 0 && <StatusTag attention>{open} to review</StatusTag>}
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
                    {worst ? <SeverityTag severity={worst} /> : <span className="font-mono text-label text-muted uppercase">Not inspected</span>}
                    <span className="font-mono text-label text-muted uppercase">
                      {points} point{points === 1 ? "" : "s"}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export function AssetsView() {
  return (
    <Shell breadcrumb={["Assets"]} current="assets">
      <Suspense>
        <Assets />
      </Suspense>
    </Shell>
  );
}
