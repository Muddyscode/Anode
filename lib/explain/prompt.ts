// The explain step's instructions to Claude. Claude ranks mechanisms and picks recommendations;
// it never grades. Its output is validated against ExplainOutput and the allowed lists.

import { z } from "zod";
import type { ExplainInput } from "@/contracts/findings";

export const EXPLAIN_MODEL = "claude-opus-5-5";

/** The shape Claude is constrained to (structured output). ExplainOutput then checks the limits. */
export const ExplainModelOutput = z.object({
  hypotheses: z.array(
    z.object({
      mechanismCode: z.string(),
      visualEvidence: z.string(),
      evidenceAnswerIds: z.array(z.string()),
    }),
  ),
  recommendationCodes: z.array(z.string()),
  additionalEscalations: z.array(z.literal("suspected_cracking")),
  possibleStaining: z.boolean(),
  summary: z.string(),
});

export const SYSTEM_PROMPT = `You are the explain step of Anode, a screening aid that helps inspectors document corrosion on coated steel.
Code has already measured the photo and graded it (ISO 4628-3 Ri, Anode severity S1 to S4). You never change, restate as different, or second-guess the grade, severity or confidence; you explain what the photo and the inspector's answers suggest.

Return:
- hypotheses: up to three likely corrosion mechanisms, most likely first, using only the allowed mechanism codes. For each, one or two plain sentences of visual evidence that a field inspector can check on the photo, and the answerIds of any context answers that support it. A mechanism marked possibilityOnly (MIC) may be listed but never first.
- recommendationCodes: up to five codes from the allowed recommendations only, most urgent first. Never write your own advice.
- additionalEscalations: ["suspected_cracking"] only if the photo shows a linear feature that could be a crack; otherwise [].
- possibleStaining: true if some discolouration may be staining (run-off, deposits) rather than rust.
- summary: two or three sentences for the report, in plain English, stating what is seen and the most likely mechanism. No pit depth, wall loss or remaining life: a photo cannot show them. Do not call the asset safe.

Write like a careful materials engineer: specific, calm, no hedging filler, no marketing words.`;

export function userText(input: z.infer<typeof ExplainInput>): string {
  return [
    "Grade (from code, fixed):",
    JSON.stringify(input.grade),
    "Measurement:",
    JSON.stringify(input.measurement),
    "Asset:",
    JSON.stringify(input.asset),
    "Context answers:",
    JSON.stringify(input.answers),
    "Allowed mechanisms:",
    JSON.stringify(input.allowedMechanisms),
    "Allowed recommendations (already filtered to this severity):",
    JSON.stringify(input.allowedRecommendations),
  ].join("\n");
}
