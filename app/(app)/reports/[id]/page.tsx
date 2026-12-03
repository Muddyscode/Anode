"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ds";
import { Shell } from "@/components/app/Shell";
import { Thumb } from "@/components/app/Thumb";
import { ErrorLine, Field, LEAD, LinkButton, PageHead, Panel, Readout, Rule, SeverityTag, StatusTag, TextArea, fmtDate } from "@/components/app/ui";
import { getBlob, putBlob } from "@/lib/store/db";
import { useBlobUrl, useStore } from "@/lib/store/StoreProvider";
import { RuleError, deleteDraftReport, finalSeverity, removeFromReport, signReport, signingBlockers, voidReport } from "@/lib/store/model";

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { state, update } = useStore();
  const report = state.reports.find((r) => r.id === id);
  const pdfUrl = useBlobUrl(report?.status !== "draft" ? `report:${id}` : null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [voiding, setVoiding] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  if (!report) {
    return (
      <Shell breadcrumb={["Reports", "Not found"]} current="reports">
        <PageHead title="Report not found" />
        <div><LinkButton href="/reports" variant="secondary">All reports</LinkButton></div>
      </Shell>
    );
  }

  const items = report.inspectionIds.map((iid) => state.inspections.find((i) => i.id === iid)).filter((i) => i !== undefined);
  const blockers = signingBlockers(state, report.id);
  const replaces = state.reports.find((r) => r.id === report.replacesId);
  const replacedBy = state.reports.find((r) => r.id === report.replacedById);

  async function sign() {
    if (!report) return;
    setError("");
    setBusy(true);
    try {
      const signedAt = new Date().toISOString();
      const data = await Promise.all(
        items.map(async (inspection) => {
          const photo = await getBlob(`photo:${inspection.photo.id}`);
          if (!photo) throw new RuleError("A photo is missing from this device.");
          return {
            inspection,
            asset: state.assets.find((a) => a.id === inspection.assetId)!,
            point: state.points.find((p) => p.id === inspection.pointId)!,
            photo,
          };
        }),
      );
      const { buildReportPdf, sha256Hex } = await import("@/lib/pdf/report");
      const bytes = await buildReportPdf({ report, signer: state.profile!, signedAt, items: data });
      const hash = await sha256Hex(bytes);
      await putBlob(`report:${report.id}`, new Blob([bytes as BlobPart], { type: "application/pdf" }));
      update((s, ctx) => signReport(s, { ...ctx, now: signedAt }, report.id, hash));
    } catch (e) {
      setError(e instanceof RuleError ? e.message : "The PDF could not be built. Nothing was signed.");
    } finally {
      setBusy(false);
    }
  }

  const statusWord = report.status === "draft" ? "Draft" : report.status === "signed" ? "Signed" : "Void";

  return (
    <Shell breadcrumb={["Reports", report.number]} current="reports">
      <PageHead title={report.title} lead={`${report.number} · ${items.length} finding${items.length === 1 ? "" : "s"}`}>
        <StatusTag attention={report.status === "draft"}>{statusWord}</StatusTag>
      </PageHead>

      {replaces && <p className="m-0 text-body text-muted">Replaces voided report <Link href={`/reports/${replaces.id}`} className="text-link">{replaces.number}</Link>.</p>}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section aria-labelledby="findings" className="flex flex-col gap-2">
          <Rule id="findings">Findings</Rule>
          <ul className="m-0 list-none p-0">
            {items.map((i) => {
              const point = state.points.find((p) => p.id === i.pointId)?.label ?? "Point";
              return (
                <li key={i.id} className="flex items-center gap-4 border-t border-line py-4 first:border-t-0">
                  <Thumb photoId={i.photo.id} alt={`Photo of ${point}`} className="w-24" />
                  <Link href={`/inspections/${i.id}`} className="flex min-w-0 flex-1 flex-col gap-2 text-ink no-underline">
                    <span className="text-[17px] leading-[22px] font-semibold">{point}</span>
                    <SeverityTag severity={finalSeverity(i)} />
                  </Link>
                  {report.status === "draft" && items.length > 1 && (
                    <button type="button" className="text-[14px] text-link" onClick={() => update((s) => removeFromReport(s, report.id, i.id))}>
                      Remove
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <Panel grain className="flex flex-col gap-5 p-5 md:p-6">
          {report.status === "draft" && (
            <>
              <h2 className="m-0 text-title tracking-[-0.02em] text-ink">Sign the report</h2>
              {blockers.length > 0 ? (
                <>
                  <p className="m-0 text-body text-muted">Before you can sign:</p>
                  <ul className="m-0 flex list-none flex-col gap-2 p-0">
                    {blockers.map((b) => (
                      <li key={b} className="border-l-2 border-sev-2 pl-3 text-body text-ink">{b}</li>
                    ))}
                  </ul>
                  {blockers.some((b) => b.includes("Settings")) && <div><LinkButton href="/settings" variant="secondary">Open settings</LinkButton></div>}
                </>
              ) : (
                <>
                  <dl className="m-0 grid grid-cols-2 gap-4">
                    <Readout label="Signing as" value={state.profile!.name} />
                    <Readout label="Qualification" value={state.profile!.qualification} />
                  </dl>
                  <label className="flex cursor-pointer gap-3 text-body text-ink">
                    <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} className="mt-[3px] size-5 shrink-0 accent-[var(--cobalt)]" />
                    I have reviewed each finding, its photo, grade and escalations. This is a screening record, not a certified inspection.
                  </label>
                  <ErrorLine>{error}</ErrorLine>
                  <Button onClick={() => void sign()} disabled={!confirm || busy} {...(!confirm ? { disabledReason: "Confirm the statement to sign" } : {})}>
                    {busy ? "Signing" : "Sign and build PDF"}
                  </Button>
                </>
              )}
              <div>
                <button type="button" className="text-[14px] text-link" onClick={() => { update((s) => deleteDraftReport(s, report.id)); router.push("/reports"); }}>
                  Delete draft
                </button>
              </div>
            </>
          )}

          {report.status !== "draft" && (
            <>
              <h2 className="m-0 text-title tracking-[-0.02em] text-ink">{report.status === "signed" ? "Signed" : "Void"}</h2>
              <dl className="m-0 grid grid-cols-2 gap-4">
                <Readout label="Signed by" value={report.signer?.name} />
                <Readout label="Qualification" value={report.signer?.qualification} />
                <Readout label="Signed" value={report.signedAt ? fmtDate(report.signedAt) : ""} />
                {report.voidedAt && <Readout label="Voided" value={fmtDate(report.voidedAt)} />}
              </dl>
              <div className="flex flex-col gap-1">
                <span className="font-mono text-label text-muted uppercase">SHA-256 of the PDF</span>
                <code className="font-mono text-[12px] leading-[18px] break-all text-ink">{report.sha256}</code>
              </div>
              {report.voidReason && <p className="m-0 border-l-2 border-sev-4 pl-3 text-body text-ink">{report.voidReason}</p>}
              {pdfUrl && (
                <div>
                  <a href={pdfUrl} download={`${report.number}.pdf`} className="ds-press inline-flex h-12 items-center rounded-md bg-cobalt px-[22px] font-sans text-button text-on-cobalt no-underline">
                    Download PDF <span className="ds-arrow ml-2" aria-hidden="true">↓</span>
                  </a>
                </div>
              )}
              {report.status === "signed" && !voiding && (
                <div><Button variant="secondary" onClick={() => setVoiding(true)}>Void report</Button></div>
              )}
              {voiding && (
                <form
                  className="flex flex-col gap-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    try {
                      update((s, ctx) => voidReport(s, ctx, report.id, reason));
                      setVoiding(false);
                    } catch (err) {
                      setError(err instanceof RuleError ? err.message : "The report could not be voided.");
                    }
                  }}
                >
                  <p className={`m-0 ${LEAD} text-muted`}>A signed report is never edited. Voiding keeps it on record, marked void, and frees its findings for a replacement.</p>
                  <Field label="Why is it void?" htmlFor="void-reason">
                    <TextArea id="void-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
                  </Field>
                  <ErrorLine>{error}</ErrorLine>
                  <div className="flex flex-wrap gap-3">
                    <Button variant="escalate" type="submit">Void report</Button>
                    <Button variant="secondary" onClick={() => setVoiding(false)}>Cancel</Button>
                  </div>
                </form>
              )}
              {report.status === "void" && !replacedBy && <div><LinkButton href={`/reports/new?replaces=${report.id}`}>Reissue report</LinkButton></div>}
              {replacedBy && <p className="m-0 text-body text-muted">Replaced by <Link href={`/reports/${replacedBy.id}`} className="text-link">{replacedBy.number}</Link>.</p>}
            </>
          )}
        </Panel>
      </div>
    </Shell>
  );
}
