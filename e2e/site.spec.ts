// Navigation, the command menu, the workflow loop, accordions and the primary call to action.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

test("the command menu opens from the keyboard and the search widget, and runs a command", async ({ page }) => {
  await page.goto("/");
  const dialog = page.getByRole("dialog", { name: "Command menu" });
  await expect(page.locator("html")).toHaveAttribute("data-commands", "ready");
  await page.keyboard.press("Control+k");
  await expect(dialog).toBeVisible();
  const box = page.getByRole("combobox", { name: "Search actions, pages and assets" });
  await expect(box).toBeFocused();
  await expect(dialog.getByRole("group", { name: "Actions" })).toBeVisible();
  const r = await new AxeBuilder({ page }).include("dialog").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
  await box.fill("galvanic");
  await expect(dialog.getByRole("option")).toHaveCount(2); // the tool, then "Search assets for"
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/tools\/galvanic$/);
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Search and actions" }).click();
  await expect(dialog).toBeVisible();
  await box.fill("dark");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", /dark|light/);
});

test("tools are folded into one labelled menu", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) {
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.getByRole("navigation", { name: "Menu" });
    for (const g of ["Inspect", "Calculators", "Reference"]) await expect(menu.getByRole("group", { name: g })).toBeVisible();
    await menu.getByRole("link", { name: "Remaining life" }).click();
  } else {
    await page.getByRole("button", { name: "Tools" }).click();
    await expect(page.getByRole("group", { name: "Calculators" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Reference" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("group", { name: "Calculators" })).toBeHidden();
    await page.getByRole("button", { name: "Tools" }).click();
    await page.getByRole("group", { name: "Calculators" }).getByRole("link", { name: /Remaining life/ }).click();
  }
  await expect(page).toHaveURL(/\/tools\/remaining-life$/);
});

test("the workflow steps are tabs, and the FAQ is folded away", async ({ page }) => {
  await page.goto("/");
  const tabs = page.getByRole("tablist", { name: "Steps of an inspection" });
  await tabs.scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: "Play the steps" })).toBeVisible(); // reduced motion: no autoplay
  await tabs.getByRole("tab", { name: /Grade/ }).click();
  await expect(tabs.getByRole("tab", { name: /Grade/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel").getByRole("group", { name: /Grade Ri 5/ })).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect(tabs.getByRole("tab", { name: /Explain/ })).toBeFocused();
  await expect(page.getByRole("tabpanel")).toContainText("Coating breakdown with underfilm rust");

  const q = page.getByText("What does it cost?");
  await q.scrollIntoViewIfNeeded();
  const answer = page.getByText(/The app and the engineering tools are free/);
  await expect(answer).toBeHidden();
  await q.click();
  await expect(answer).toBeVisible();
});

test.describe("motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("the steps play on their own and can be paused", async ({ page }) => {
    await page.goto("/");
    const tabs = page.getByRole("tablist", { name: "Steps of an inspection" });
    await tabs.scrollIntoViewIfNeeded();
    await expect(tabs.getByRole("tab", { name: /Check/ })).toHaveAttribute("aria-selected", "true", { timeout: 8000 });
    await page.getByRole("button", { name: "Pause the steps" }).click();
    const selected = await tabs.getByRole("tab", { selected: true }).textContent();
    await page.waitForTimeout(4500);
    expect(await tabs.getByRole("tab", { selected: true }).textContent()).toBe(selected);
  });

  test("the primary button reads like a win on hover, with a stable name", async ({ page, isMobile }) => {
    test.skip(isMobile, "hover is a pointer interaction");
    await page.goto("/");
    const cta = page.getByRole("link", { name: "Start an inspection" }).first();
    const win = cta.getByText("One photo to a grade");
    await expect(win).toHaveCSS("opacity", "0");
    await cta.hover();
    await expect(win).toHaveCSS("opacity", "1");
    await expect(cta).toHaveAccessibleName("Start an inspection");
  });
});
