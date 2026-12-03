// POST /api/explain: the Claude explain step (PRD "AI approach", step 3).
// Body: { input: ExplainInput, image?: { mediaType: "image/jpeg", data: base64 } }
// 200 { output: ExplainOutput, model }  |  400 invalid input  |  422 output failed the checks
// 502 Claude refused or failed  |  503 not configured (no ANTHROPIC_API_KEY): the app then uses its rule-based draft.

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ExplainInput, ExplainOutput, checkExplainOutput } from "@/contracts/findings";
import { EXPLAIN_MODEL, ExplainModelOutput, SYSTEM_PROMPT, userText } from "@/lib/explain/prompt";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.strictObject({
  input: ExplainInput,
  image: z
    .strictObject({ mediaType: z.literal("image/jpeg"), data: z.string().max(4_000_000) })
    .optional(),
});

const err = (status: number, code: string, message: string) => NextResponse.json({ code, message }, { status });

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return err(503, "explain_unavailable", "The Claude explain step is not configured.");
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return err(400, "invalid_input", "The explain request is not valid.");
  }

  const client = new Anthropic();
  const content: Anthropic.ContentBlockParam[] = [];
  if (body.image) content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: body.image.data } });
  content.push({ type: "text", text: userText(body.input) });

  try {
    const response = await client.messages.parse({
      model: EXPLAIN_MODEL,
      max_tokens: 4000,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content }],
      output_config: { format: zodOutputFormat(ExplainModelOutput), effort: "medium" },
    });
    if (response.stop_reason === "refusal") return err(502, "explain_refused", "Claude declined to explain this photo.");
    const parsed = ExplainOutput.safeParse(response.parsed_output);
    if (!parsed.success) return err(422, "explain_invalid", "Claude's explanation did not match the contract.");
    const problems = checkExplainOutput(parsed.data, body.input);
    if (problems.length) return err(422, "explain_invalid", problems.join("; "));
    return NextResponse.json({ output: parsed.data, model: response.model });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return err(502, "explain_busy", "Claude is busy; try again shortly.");
    if (e instanceof Anthropic.APIError) return err(502, "explain_failed", `Claude returned ${e.status ?? "an error"}.`);
    return err(502, "explain_failed", "The explain step failed.");
  }
}
