"use client";

import Link from "next/link";
import { Shell } from "@/components/app/Shell";
import { Thumb } from "@/components/app/Thumb";
import { LEAD, LinkButton, PageHead, Rule, SeverityTag, StatusTag, fmtDay } from "@/components/app/ui";
import { useStore } from "@/lib/store/StoreProvider";
import { STATUS_LABEL, finalSeverity, inspectionStatus, type Inspection } from "@/lib/store/model";

export default function Inspections() {
  const { state } = useStore();
  const sorted = [...state.inspections].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = sorted.filter((i) => ["needs_review", "needs_acknowledgement"].includes(inspectionStatus(state, i)));
  const rest = sorted.filter((i) => !open.includes(i));

  const row = (i: Inspection) => {
    const st = inspectionStatus(state, i);
    const point = state.points.find((p) => p.id === i.pointId)?.label ?? "Point";
    const asset = state.assets.find((a) => a.id === i.assetId)?.name ?? "";
    return (
      <li key={i.id} className="border-t border-line first:border-t-0">
        <Link href={`/inspections/${i.id}`} className="flex items-center gap-4 py-4 text-ink no-underline">
          <Thumb photoId={i.photo.id} alt={`Photo of ${point}`} className="w-24 md:w-32" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="text-card font-medium text-ink">{point}</span>
            <span className="text-small text-muted">{asset} · {fmtDay(i.createdAt)}</span>
            <div className="flex flex-wrap items-center gap-3">
              <SeverityTag severity={finalSeverity(i)} />
              <span className="font-mono text-readout text-muted">Ri {i.grade.gradeValue}</span>
              <span className="sm:hidden">
                <StatusTag attention={open.includes(i)}>{STATUS_LABEL[st]}</StatusTag>
              </span>
            </div>
          </div>
          <span className="hidden shrink-0 sm:inline-flex">
            <StatusTag attention={open.includes(i)}>{STATUS_LABEL[st]}</StatusTag>
          </span>
        </Link>
      </li>
    );
  };

  return (
    <Shell breadcrumb={["Inspections"]} current="inspections">
      <PageHead title="Inspections">
        <LinkButton href="/capture">New inspection</LinkButton>
      </PageHead>
      {sorted.length === 0 ? (
        <p className={`m-0 ${LEAD} text-muted`}>No inspections yet. Photograph a corroded surface and Anode drafts the finding for you to review.</p>
      ) : (
        <>
          {open.length > 0 && (
            <section aria-labelledby="open" className="flex flex-col gap-2">
              <Rule id="open">Needs you</Rule>
              <ul className="ds-stagger m-0 list-none p-0">{open.map(row)}</ul>
            </section>
          )}
          {rest.length > 0 && (
            <section aria-labelledby="done" className="flex flex-col gap-2">
              <Rule id="done">Reviewed</Rule>
              <ul className="ds-stagger m-0 list-none p-0">{rest.map(row)}</ul>
            </section>
          )}
        </>
      )}
    </Shell>
  );
}
