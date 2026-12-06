"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Shell } from "@/components/app/Shell";
import { Thumb } from "@/components/app/Thumb";
import { LinkButton, PageHead, Panel, Readout, Rule, SeverityTag, StatusTag, fmtDay } from "@/components/app/ui";
import { ASSET_TYPE, ENVIRONMENT, MATERIAL } from "@/lib/labels";
import { useStore } from "@/lib/store/StoreProvider";
import { STATUS_LABEL, finalSeverity, inspectionStatus } from "@/lib/store/model";

export default function AssetPage() {
  const { id } = useParams<{ id: string }>();
  const { state } = useStore();
  const asset = state.assets.find((a) => a.id === id);

  if (!asset) {
    return (
      <Shell breadcrumb={["Assets", "Not found"]} current="assets">
        <PageHead title="Asset not found" />
        <p className="m-0 text-body text-muted">It may have been deleted on this device.</p>
        <div><LinkButton href="/assets" variant="secondary">Back to assets</LinkButton></div>
      </Shell>
    );
  }

  const points = state.points.filter((p) => p.assetId === asset.id);
  const flags = [
    asset.isInsulated && "Insulated",
    asset.isPressureContaining && "Pressure-containing",
    asset.failureCouldInjure && "Failure could injure",
  ].filter(Boolean) as string[];

  return (
    <Shell breadcrumb={["Assets", asset.name]} current="assets">
      <PageHead title={asset.name} lead={`${ASSET_TYPE[asset.assetType]}${asset.location ? `, ${asset.location}` : ""}`}>
        <LinkButton href={`/capture?asset=${asset.id}`} variant="secondary">Inspect this asset</LinkButton>
      </PageHead>

      <Panel grain className="p-5 md:p-6">
        <dl className="m-0 grid grid-cols-2 gap-5 md:grid-cols-4">
          <Readout label="Material" value={MATERIAL[asset.material]} />
          <Readout label="Coating" value="Coated" />
          <Readout label="Environment" value={ENVIRONMENT[asset.environment]} />
          <Readout label="Escalation flags" value={flags.length ? flags.join(", ") : "None"} />
        </dl>
      </Panel>

      <section aria-labelledby="points" className="flex flex-col gap-4">
        <Rule id="points">Inspection points</Rule>
        {points.length === 0 ? (
          <p className="m-0 text-body text-muted">No points yet. Start an inspection and name the spot you photograph; Anode keeps its history.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {points.map((p) => {
              const history = state.inspections.filter((i) => i.pointId === p.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
              return (
                <li key={p.id}>
                  <Panel className="flex flex-col gap-3 p-4 md:p-5">
                    <h3 className="m-0 text-card font-medium text-ink">{p.label}</h3>
                    <ul className="m-0 flex list-none flex-col p-0">
                      {history.map((i) => {
                        const st = inspectionStatus(state, i);
                        return (
                          <li key={i.id} className="border-t border-line first:border-t-0">
                            <Link href={`/inspections/${i.id}`} className="flex items-center gap-4 py-3 text-ink no-underline">
                              <Thumb photoId={i.photo.id} alt={`Photo of ${p.label}`} className="w-20 md:w-24" />
                              <div className="flex min-w-0 flex-1 flex-col gap-2 md:flex-row md:items-center md:gap-6">
                                <span className="font-mono text-readout whitespace-nowrap text-ink">Ri {i.grade.gradeValue} / {i.measurement.percentAreaRusted.toFixed(2)}%</span>
                                <SeverityTag severity={finalSeverity(i)} />
                                <span className="font-mono text-label whitespace-nowrap text-muted uppercase md:ml-auto">{fmtDay(i.createdAt)}</span>
                                <span className="sm:hidden">
                                  <StatusTag attention={st === "needs_review" || st === "needs_acknowledgement"}>{STATUS_LABEL[st]}</StatusTag>
                                </span>
                              </div>
                              <span className="hidden shrink-0 sm:inline-flex">
                                <StatusTag attention={st === "needs_review" || st === "needs_acknowledgement"}>{STATUS_LABEL[st]}</StatusTag>
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </Panel>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </Shell>
  );
}
