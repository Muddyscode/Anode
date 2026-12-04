// The app's library must say exactly what the database says.
import { describe, expect, it } from "vitest";
import { migrationsSql } from "@/contracts/test-helpers";
import { MECHANISMS, QUESTIONS, RECOMMENDATIONS } from "./library";

const sql = migrationsSql();
const unquote = (s: string) => s.replaceAll("''", "'");

describe("library matches the migrations", () => {
  it("recommendations", () => {
    const rows = [...sql.matchAll(/\('([a-z_]+)', (\d+), '((?:[^']|'')+)', (null|'S[1-4]')\)/g)]
      .filter((m) => !m[1]!.startsWith("dev_") && !m[1]!.startsWith("t_"))
      .map((m) => ({ code: m[1], version: Number(m[2]), text: unquote(m[3]!), minSeverity: m[4] === "null" ? null : m[4]!.slice(1, 3) }));
    expect(rows).toEqual(RECOMMENDATIONS);
  });

  it("context questions", () => {
    const block = sql.slice(sql.indexOf("insert into public.context_question (key, prompt, answer_type, options, sort_order) values\n  ('exposure'"));
    const rows = [...block.matchAll(/\('([a-z_]+)', '((?:[^']|'')+)', '([a-z_]+)',\s*(null|'(\[[^\]]*\])'), (\d+)\)/g)].map((m) => ({
      key: m[1],
      prompt: unquote(m[2]!),
      answerType: m[3],
      options: m[5] ? JSON.parse(m[5]) : null,
      sortOrder: Number(m[6]),
    }));
    expect(rows).toEqual(QUESTIONS);
  });

  it("mechanisms", () => {
    const rows = [...sql.matchAll(/\('([a-z_]+)', '([^']+)', (true|false), (null|'suspected_cui')\)/g)].map((m) => ({
      code: m[1],
      name: m[2],
      possibilityOnly: m[3] === "true",
      escalation: m[4] === "null" ? null : "suspected_cui",
    }));
    expect(rows).toEqual(MECHANISMS);
  });
});
