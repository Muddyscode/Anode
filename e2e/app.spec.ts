// The inspection flow in a real browser: capture, grade, review, escalate, sign, download.
// Accessibility (WCAG 2.1 AA) on every screen in both themes. No Claude key in tests: the explain
// step falls back to the rule-based draft, which is what an unconfigured deployment shows.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const axe = async (page: Page) => {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")} (${v.help})`)).toEqual([]);
};

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    // The explain endpoint answers 503 when Claude is not configured; that is expected here.
    if (m.type() === "error" && !m.text().includes("503")) errors.push(m.text());
  });
  return errors;
}

async function reviewAs(page: Page) {
  const name = page.getByLabel("Full name");
  if (await name.isVisible()) {
    await name.fill("Ada Obi");
    await page.getByLabel("Qualification").fill("AMPP CIP Level 2");
    await page.getByRole("button", { name: "Continue to review" }).click();
  }
}

test.use({ reducedMotion: "reduce" });

test("landing page explains the product and opens the app", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Rust is a measurement, not a guess." })).toBeVisible();
  await expect(page.getByRole("group", { name: /Grade Ri 5/ }).first()).toBeVisible();
  await expect(page.getByRole("tablist", { name: "Steps of an inspection" }).getByRole("tab")).toHaveCount(6);
  await axe(page);
  await page.getByRole("link", { name: "Try the samples" }).click();
  await expect(page).toHaveURL(/\/assets$/);
  expect(errors).toEqual([]);
});

test("capture a sample photo, grade it, review it", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/assets/new");
  await page.getByLabel("Name", { exact: true }).fill("Pipe rack PR-2");
  for (const q of ["Is it insulated or clad?", "Does it contain pressure?", "Could its failure injure someone?"]) {
    await page.getByRole("group", { name: q }).getByRole("button", { name: q.startsWith("Could") ? "Yes" : "No" }).click();
  }
  await axe(page);
  await page.getByRole("button", { name: "Save asset" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Pipe rack PR-2" })).toBeVisible();

  await page.getByRole("link", { name: "Inspect this asset" }).click();
  await expect(page).toHaveURL(/\/capture\?asset=/);
  await page.getByLabel("Inspection point", { exact: true }).fill("Shoe 4, south");
  await page.getByRole("button", { name: "Continue" }).click();

  // No scale reference: the photo check refuses it.
  await page.getByRole("button", { name: "Light rust" }).click();
  await page.getByRole("button", { name: "No scale reference" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("No scale reference");
  await page.getByRole("button", { name: "Ruler" }).click();
  await expect(page.getByText("Sharp")).toBeVisible();
  await axe(page);
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByRole("group", { name: /What does the coating look like/ }).getByRole("button", { name: "Intact" }).click();
  await axe(page);
  await page.getByRole("button", { name: "Grade photo" }).click();

  await expect(page).toHaveURL(/\/inspections\/.+/, { timeout: 30_000 });
  await expect(page.getByRole("group", { name: "Grade Ri 3, 0.85 percent rusted, ISO 4628-3" })).toBeVisible();
  // Rule 5 / D2: injury risk escalates even below S3.
  await expect(page.getByRole("heading", { name: "Failure could injure someone" })).toBeVisible();
  await expect(page.getByText(/Explained by Rule-based draft/)).toBeVisible();
  await axe(page);

  await reviewAs(page);
  await page.getByRole("button", { name: "Reject" }).click();
  await page.getByRole("button", { name: "Reject finding" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Say why");
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Accept finding" }).click();
  await expect(page.getByText(/Accepted by Ada Obi/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Add to a report/ })).toHaveCount(0); // escalation still open
  await page.getByLabel("What did you do about it?").fill("Shoe area barriered; referred to the integrity lead.");
  await page.getByRole("button", { name: "Acknowledge escalation" }).click();
  await expect(page.getByRole("link", { name: /Add to a report/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test("sample data to a signed, verifiable PDF, then void and reissue", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  await page.goto("/assets");
  await axe(page);
  await page.getByRole("button", { name: "Load sample data" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Tank T-04 (sample)" })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("S4 Critical")).toBeVisible();

  // The command menu finds the asset by name.
  await expect(page.locator("html")).toHaveAttribute("data-commands", "ready");
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox", { name: "Search actions, pages and assets" }).fill("T-04");
  await expect(page.getByRole("option", { name: /Tank T-04 \(sample\)/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Command menu" })).toBeHidden();
  await axe(page);

  const links = await page.locator('a[href^="/inspections/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  expect(links).toHaveLength(3);
  for (const href of links) {
    await page.goto(href);
    await reviewAs(page);
    await page.getByRole("button", { name: "Accept finding" }).click();
    const ack = page.getByLabel("What did you do about it?");
    if (await ack.count()) {
      await ack.fill("Referred to the site integrity lead.");
      await page.getByRole("button", { name: "Acknowledge escalation" }).click();
    }
    await expect(page.getByRole("link", { name: /Add to a report/ })).toBeVisible();
  }

  await page.goto("/reports");
  await axe(page);
  await page.getByRole("link", { name: "New report" }).click();
  await page.getByRole("button", { name: "Create report" }).click();
  await expect(page.getByRole("heading", { name: "Sign the report" })).toBeVisible();
  await axe(page);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Sign and build PDF" }).click();
  const hash = page.locator("code");
  await expect(hash).toHaveText(/^[0-9a-f]{64}$/, { timeout: 30_000 });
  await axe(page);

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: /Download PDF/ }).click()]);
  const bytes = readFileSync((await download.path())!);
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  expect(createHash("sha256").update(bytes).digest("hex")).toBe(await hash.textContent());

  await page.getByRole("button", { name: "Void report" }).click();
  await page.getByLabel("Why is it void?").fill("Wrong point label on the flange.");
  await page.getByRole("button", { name: "Void report" }).last().click();
  await expect(page.getByRole("heading", { name: "Void" })).toBeVisible();
  await page.getByRole("link", { name: "Reissue report" }).click();
  await page.getByRole("button", { name: "Create report" }).click();
  await expect(page.getByText(/Replaces voided report ANO-0001/)).toBeVisible();
  expect(errors).toEqual([]);
});

for (const theme of ["light", "dark"] as const) {
  test(`${theme} theme: settings and empty screens pass axe`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    for (const path of ["/", "/assets", "/inspections", "/reports", "/settings", "/capture", "/tools", "/tools/rust-grade", "/tools/remaining-life", "/tools/galvanic", "/methods"]) {
      await page.goto(path);
      await axe(page);
    }
  });
}
