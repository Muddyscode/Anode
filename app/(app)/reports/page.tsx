"use client";

import Link from "next/link";
import { Shell } from "@/components/app/Shell";
import { LEAD, LinkButton, PageHead, StatusTag, fmtDay } from "@/components/app/ui";
import { useStore } from "@/lib/store/StoreProvider";
import { inspectionStatus } from "@/lib/store/model";

export default function Reports() {
  const { state } = useStore();
  const ready = state.inspections.filter((i) => inspectionStatus(state, i) === "ready").length;
  const reports = [...state.reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <Shell breadcrumb={["Reports"]} current="reports">
      <PageHead title="Reports" lead={ready ? `${ready} reviewed finding${ready === 1 ? "" : "s"} ready to go into a report.` : undefined}>
        {ready > 0 && <LinkButton href="/reports/new">New report</LinkButton>}
      </PageHead>
      {reports.length === 0 ? (
        <p className={`m-0 max-w-[620px] ${LEAD} text-muted`}>
          A report gathers reviewed findings into one PDF that you sign. Once signed it never changes; if something is wrong you void it with a reason and reissue.
        </p>
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0">
          {reports.map((r) => (
            <li key={r.id}>
              <Link href={`/reports/${r.id}`} className="flex items-center gap-5 rounded-md border border-line bg-surface p-5 text-ink no-underline transition-colors hover:border-line-strong">
                <span className="font-mono text-readout text-muted">{r.number}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className={`text-[17px] leading-[22px] font-semibold ${r.status === "void" ? "text-muted line-through" : "text-ink"}`}>{r.title}</span>
                  <span className="text-[14px] leading-[20px] text-muted">
                    {r.inspectionIds.length} finding{r.inspectionIds.length === 1 ? "" : "s"} · {r.signedAt ? `signed ${fmtDay(r.signedAt)}` : `created ${fmtDay(r.createdAt)}`}
                  </span>
                </span>
                <StatusTag attention={r.status === "draft"}>{r.status === "draft" ? "Draft" : r.status === "signed" ? "Signed" : "Void"}</StatusTag>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}
