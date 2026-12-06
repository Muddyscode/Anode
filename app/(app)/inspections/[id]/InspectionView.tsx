"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, Nameplate, PhotoFrame, SEVERITIES, SEVERITY, SeverityGauge, SeverityMarker, type Severity } from "@/components/ds";
import { Shell } from "@/components/app/Shell";
import { Accordion } from "@/components/site/Accordion";
import { Choice, ErrorLine, Field, LEAD, LinkButton, PageHead, Panel, Readout, Rule, StatusTag, TextArea, TextInput, fmtDate } from "@/components/app/ui";
import { DEFECT, ESCALATION, SCALE } from "@/lib/labels";
import { QUESTIONS, mechanismName, recommendationText } from "@/lib/library";
import { STANDARD } from "@/lib/grading";
import { useBlobUrl, useStore } from "@/lib/store/StoreProvider";
import {
  RuleError,
  STATUS_LABEL,
  acknowledgeEscalation,
  finalSeverity,
  finalSummary,
  inspectionStatus,
  lockingReport,
  reviewFinding,
  type EscalationState,
  type Inspection,
} from "@/lib/store/model";

const ANSWER_LABEL: Record<string, string> = {
  exposure: "Exposure",
  coating_condition: "Coating",
  standing_water: "Standing water",
  crevice_present: "At a joint or crevice",
  dissimilar_metal_contact: "Touching another metal",
  deposits_present: "Deposits",
  possible_staining_source: "Possible staining",
  years_since_coating: "Years since coating",
};

function answerText(v: Inspection["answers"][number]["value"]) {
  if (v === true) return "Yes";
  if (v === false) return "No";
  return String(v);
}

function EscalationCard({ e, locked, onAck }: { e: EscalationState; locked: boolean; onAck: (note: string) => void }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const copy = ESCALATION[e.reason];
  return (
    <div className="flex flex-col gap-3 rounded-md border-[1.5px] border-sev-4 bg-surface p-4">
      <div className="flex flex-col gap-1">
        <h3 className="m-0 text-card font-medium text-ink">{copy.title}</h3>
        <p className="m-0 text-body text-muted">{copy.body}</p>
      </div>
      {e.acknowledgedAt ? (
        <p className="m-0 border-l-2 border-line-strong pl-3 text-body text-ink">
          {e.note} <span className="text-muted">({e.acknowledgedBy}, {fmtDate(e.acknowledgedAt)})</span>
        </p>
      ) : locked ? null : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (!note.trim()) return setError("Write what you did: who you referred it to, or the action taken.");
            onAck(note);
          }}
        >
          <Field label="What did you do about it?" htmlFor={`ack-${e.reason}`}>
            <TextArea id={`ack-${e.reason}`} value={note} onChange={(x) => setNote(x.target.value)} rows={2} />
          </Field>
          <ErrorLine>{error}</ErrorLine>
          <div>
            <Button variant="escalate" type="submit">Acknowledge escalation</Button>
          </div>
        </form>
      )}
    </div>
  );
}

/** Reviews are attributed by name, so ask for it once before the first review. */
function WhoIsReviewing() {
  const { update } = useStore();
  const [name, setName] = useState("");
  const [qualification, setQualification] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || !qualification.trim()) return setError("Add your name and qualification. Every review and signature carries them.");
        update((s) => ({ ...s, profile: { name: name.trim(), qualification: qualification.trim() } }));
      }}
    >
      <p className="m-0 text-body text-muted">Who is reviewing? Your name goes on every decision and report.</p>
      <Field label="Full name" htmlFor="rv-name">
        <TextInput id="rv-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </Field>
      <Field label="Qualification" htmlFor="rv-qual" hint="For example AMPP CIP Level 2.">
        <TextInput id="rv-qual" value={qualification} onChange={(e) => setQualification(e.target.value)} />
      </Field>
      <ErrorLine>{error}</ErrorLine>
      <div><Button type="submit">Continue to review</Button></div>
    </form>
  );
}

function ReviewPanel({ i, locked }: { i: Inspection; locked: boolean }) {
  const { state, update } = useStore();
  const [mode, setMode] = useState<"idle" | "edit" | "reject">("idle");
  const [severity, setSeverity] = useState<Severity>(i.grade.severity);
  const [summary, setSummary] = useState(i.explanation.summary);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const run = (f: () => void) => {
    setError("");
    try {
      f();
      setMode("idle");
      setReason("");
    } catch (e) {
      setError(e instanceof RuleError ? e.message : "That did not save.");
    }
  };

  if (i.review && mode === "idle") {
    const verb = { accept: "Accepted", edit: "Edited", reject: "Rejected" }[i.review.decision];
    return (
      <div className="flex flex-col gap-3">
        <p className="m-0 text-body text-ink">
          {verb} by {i.review.by}, {fmtDate(i.review.at)}.
          {i.review.reason && <span className="text-muted"> {i.review.reason}</span>}
        </p>
        {!locked && (
          <div>
            <Button variant="secondary" onClick={() => setMode("edit")}>Change review</Button>
          </div>
        )}
      </div>
    );
  }
  if (locked) return null;
  if (!state.profile) return <WhoIsReviewing />;

  return (
    <div className="flex flex-col gap-5">
      {mode === "idle" && (
        <>
          <p className="m-0 text-body text-muted">This finding is a draft until you decide. Edits are kept as feedback for the model.</p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => run(() => update((s, ctx) => reviewFinding(s, ctx, i.id, { decision: "accept" })))}>Accept finding</Button>
            <Button variant="secondary" onClick={() => setMode("edit")}>Edit</Button>
            <Button variant="secondary" onClick={() => setMode("reject")}>Reject</Button>
          </div>
        </>
      )}
      {mode === "edit" && (
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => update((s, ctx) => reviewFinding(s, ctx, i.id, { decision: "edit", severity, summary, reason })));
          }}
        >
          <Choice label="Severity" value={severity} options={SEVERITIES.map((s) => ({ value: s, label: `${s} ${SEVERITY[s].name}` }))} onChange={setSeverity} />
          <Field label="Summary for the report" htmlFor="summary">
            <TextArea id="summary" value={summary} onChange={(e) => setSummary(e.target.value)} rows={4} />
          </Field>
          <Field label="Why you changed it" htmlFor="edit-reason">
            <TextArea id="edit-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
          </Field>
          <ErrorLine>{error}</ErrorLine>
          <div className="flex flex-wrap gap-3">
            <Button type="submit">Save edit</Button>
            <Button variant="secondary" onClick={() => setMode("idle")}>Cancel</Button>
          </div>
        </form>
      )}
      {mode === "reject" && (
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => update((s, ctx) => reviewFinding(s, ctx, i.id, { decision: "reject", reason })));
          }}
        >
          <Field label="Why is it wrong?" htmlFor="reject-reason" hint="For example: staining, not rust; or the outline missed the main patch.">
            <TextArea id="reject-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
          </Field>
          <ErrorLine>{error}</ErrorLine>
          <div className="flex flex-wrap gap-3">
            <Button type="submit">Reject finding</Button>
            <Button variant="secondary" onClick={() => setMode("idle")}>Cancel</Button>
          </div>
        </form>
      )}
      <ErrorLine>{mode === "idle" ? error : ""}</ErrorLine>
    </div>
  );
}

export function InspectionView() {
  const { id } = useParams<{ id: string }>();
  const fresh = useSearchParams().get("fresh") === "1";
  const { state, update } = useStore();
  const i = state.inspections.find((x) => x.id === id);
  const photoUrl = useBlobUrl(i ? `photo:${i.photo.id}` : null);

  if (!i) {
    return (
      <Shell breadcrumb={["Inspections", "Not found"]} current="inspections">
        <PageHead title="Inspection not found" />
        <div><LinkButton href="/inspections" variant="secondary">All inspections</LinkButton></div>
      </Shell>
    );
  }

  const asset = state.assets.find((a) => a.id === i.assetId);
  const point = state.points.find((p) => p.id === i.pointId);
  const status = inspectionStatus(state, i);
  const report = lockingReport(state, i.id);
  const locked = Boolean(report);
  const severity = finalSeverity(i);
  const edited = severity !== i.grade.severity;
  const history = state.audit.filter((a) => a.subject === i.id);

  return (
    <Shell breadcrumb={[asset?.name ?? "Asset", point?.label ?? "Point"]} current="inspections">
      <PageHead title={point?.label ?? "Inspection"} lead={`${asset?.name ?? ""} · ${fmtDate(i.createdAt)}`}>
        <StatusTag attention={status === "needs_review" || status === "needs_acknowledgement"}>{STATUS_LABEL[status]}</StatusTag>
      </PageHead>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="-mx-4 md:mx-0">
          <PhotoFrame
            {...(photoUrl ? { src: photoUrl } : {})}
            alt={`Photo of ${point?.label ?? "the inspection point"} with the corroded area outlined`}
            widthPx={i.photo.widthPx}
            heightPx={i.photo.heightPx}
            outline={i.measurement.outline.coordinates}
            state="measured"
            caption={`${point?.label ?? ""} / ${DEFECT[i.defectType]}`}
            {...(i.photo.scale !== "none" ? { scaleLabel: SCALE[i.photo.scale].toUpperCase() } : {})}
          />
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap gap-4">
            <Nameplate standard={STANDARD.code} grade={i.grade.gradeValue} percentRusted={i.measurement.percentAreaRusted} />
            <SeverityGauge severity={severity} confidence={i.grade.confidence} animate={fresh} />
          </div>
          <SeverityMarker severity={severity} animate={fresh} />
          {(i.grade.severityRaisedReason || edited) && (
            <p className="m-0 border-l-2 border-line-strong pl-3 text-body text-muted">
              {edited ? `The inspector changed the severity from ${i.grade.severity} to ${severity}.` : i.grade.severityRaisedReason}
            </p>
          )}
          {i.escalations.length > 0 && (
            <div className="flex flex-col gap-3">
              {i.escalations.map((e) => (
                <EscalationCard key={e.reason} e={e} locked={locked || !state.profile} onAck={(note) => update((s, ctx) => acknowledgeEscalation(s, ctx, i.id, e.reason, note))} />
              ))}
            </div>
          )}
          <Panel className="flex flex-col gap-4 p-5">
            <h2 className="m-0 text-title text-ink">Your review</h2>
            <ReviewPanel i={i} locked={locked} />
            {status === "ready" && (
              <div><LinkButton href={`/reports/new?i=${i.id}`}>Add to a report <span className="ds-arrow" aria-hidden="true">→</span></LinkButton></div>
            )}
            {report && (
              <p className="m-0 text-body text-muted">
                In signed report <Link href={`/reports/${report.id}`} className="text-link">{report.number}</Link>. Void the report to change this finding.
              </p>
            )}
          </Panel>
        </div>
      </div>

      <section aria-labelledby="summary" className="flex flex-col gap-4">
        <Rule id="summary">What Anode sees</Rule>
        <p className={`m-0 max-w-[760px] ${LEAD} text-ink`}>{finalSummary(i)}</p>
        <p className="m-0 text-small text-muted">
          Explained by {i.explanation.source === "claude" ? (i.explanation.model ?? "Claude") : "Rule-based draft"}. The grade comes from the rules, never from the explanation.
        </p>
        {i.explanation.possibleStaining && (
          <p className="m-0 max-w-[760px] border-l-2 border-sev-2 pl-3 text-body text-ink">Some marks may be staining rather than rust. Wipe and scrape before acting on the grade.</p>
        )}
      </section>

      <div className="grid gap-10 md:grid-cols-2">
        <section aria-labelledby="mechanisms" className="flex flex-col gap-4">
          <Rule id="mechanisms">Likely mechanisms</Rule>
          <ol className="m-0 flex list-none flex-col gap-5 p-0">
            {i.explanation.hypotheses.map((h, n) => {
              const cited = i.answers.filter((a) => h.evidenceAnswerIds.includes(a.answerId));
              return (
                <li key={h.mechanismCode} className="flex gap-4">
                  <span className="font-mono text-title text-muted">{n + 1}</span>
                  <div className="flex flex-col gap-1">
                    <h3 className="m-0 text-card font-medium text-ink">{mechanismName(h.mechanismCode)}</h3>
                    <p className="m-0 text-body text-muted">{h.visualEvidence}</p>
                    {cited.length > 0 && (
                      <p className="m-0 text-small text-muted">
                        From your answers: {cited.map((a) => `${QUESTIONS.find((q) => q.key === a.questionKey)?.prompt.replace(/\?.*$/, "")}: ${answerText(a.value)}`).join("; ")}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
        <section aria-labelledby="next" className="flex flex-col gap-4">
          <Rule id="next">Next steps</Rule>
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {i.explanation.recommendationCodes.map((code, n) => (
              <li key={code} className="flex gap-4 border-b border-line pb-3 last:border-b-0">
                <span className="font-mono text-readout text-muted">{String(n + 1).padStart(2, "0")}</span>
                <span className="text-body text-ink">{recommendationText(code)}</span>
              </li>
            ))}
          </ol>
          <p className="m-0 text-small text-muted">From Anode&rsquo;s fixed recommendation library. Pit depth and wall loss need thickness readings; a photo cannot show them.</p>
        </section>
      </div>

      <Accordion
        items={[
          {
            title: "Your answers",
            body: (
              <dl className="m-0 grid grid-cols-2 gap-5 md:grid-cols-4">
                {i.answers.map((a) => (
                  <Readout key={a.answerId} label={ANSWER_LABEL[a.questionKey] ?? a.questionKey.replaceAll("_", " ")} value={answerText(a.value)} />
                ))}
              </dl>
            ),
          },
          {
            title: "Record and audit trail",
            body: (
              <div className="flex flex-col gap-5">
                <dl className="m-0 grid grid-cols-2 gap-5 md:grid-cols-4">
                  <Readout label="Standard" value={`${STANDARD.code}:${STANDARD.edition}`} />
                  <Readout label="Measured by" value={`${i.measurement.modelName} ${i.measurement.modelVersion}`} />
                  <Readout label="Model confidence" value={`${(i.measurement.modelConfidence * 100).toFixed(1)}%`} />
                  <Readout label="Grading rules" value={i.grade.gradingRulesVersion} />
                  <Readout label="Remaining life" value="Needs thickness data" />
                </dl>
                {history.length > 0 && (
                  <ol className="m-0 flex list-none flex-col gap-2 border-t border-line p-0 pt-4">
                    {history.map((h) => (
                      <li key={h.id} className="flex flex-wrap gap-x-4 text-small">
                        <span className="font-mono text-muted">{fmtDate(h.at)}</span>
                        <span className="text-ink">{h.action.replaceAll("_", " ")}</span>
                        <span className="text-muted">{h.detail}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ),
          },
        ]}
      />
    </Shell>
  );
}
