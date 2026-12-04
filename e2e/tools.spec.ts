// The engineering tools and the methods page: they compute, they answer live, and motion respects
// reduced-motion settings.
import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

test("rust grade explorer follows the published bands and the low-confidence rule", async ({ page }) => {
  await page.goto("/tools/rust-grade");
  const result = page.getByRole("region", { name: "Result" });
  await expect(result.getByText("Ri 3", { exact: true }).first()).toBeVisible();
  await page.getByLabel("Area rusted").fill("0.7"); // slider position, log scale: about 3.9%
  await expect(result.getByRole("group", { name: /Severity S3, Significant/ })).toBeVisible();
  await page.getByRole("button", { name: /^Low/ }).click();
  await expect(result.getByRole("group", { name: /Severity S4, Critical/ })).toBeVisible();
  await expect(result.getByText(/raised from S3 to S4/)).toBeVisible();
});

test("remaining life uses the governing rate and converts units", async ({ page }) => {
  await page.goto("/tools/remaining-life");
  const result = page.getByRole("region", { name: "Result" });
  // Defaults: 12.7 → 10.9 mm over 13 y (0.138 mm/y); 11.6 → 10.9 over 5 y (0.140 mm/y) governs.
  await expect(result.getByText("0.140 mm/y")).toBeVisible();
  await expect(result.getByText("17.9", { exact: true })).toBeVisible();
  await expect(result.getByText("2034-05-05")).toBeVisible();
  await page.getByRole("button", { name: "Inches" }).click();
  await expect(result.getByText("5.5 mpy")).toBeVisible();
  await page.getByLabel(/Required minimum/).fill("0.5");
  await expect(result.getByText("Below minimum thickness")).toBeVisible();
});

test("galvanic check names the anode and scales risk with area", async ({ page }) => {
  await page.goto("/tools/galvanic");
  const result = page.getByRole("region", { name: "Result" });
  await expect(result.getByText("0.56", { exact: true })).toBeVisible();
  await expect(result.getByText("High risk")).toBeVisible();
  await page.getByLabel("First metal").selectOption("cuni_90_10");
  await page.getByLabel("Second metal").selectOption("cuni_70_30");
  await expect(result.getByText("Negligible risk")).toBeVisible();
});

test("methods page shows the rules in force", async ({ page }) => {
  await page.goto("/methods");
  await expect(page.getByRole("heading", { level: 1, name: "Methods and limits." })).toBeVisible();
  await expect(page.getByRole("table", { name: "Percent of area rusted to Ri and severity" }).getByRole("row")).toHaveCount(7);
  await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Galvanic couple check" })).toBeVisible();
});

test("reduced motion shows final states with nothing hidden", async ({ page }) => {
  await page.goto("/");
  expect(await page.locator(".ds-needle").first().evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  expect(await page.locator(".ds-outline-draw").first().evaluate((el) => getComputedStyle(el).strokeDashoffset)).toMatch(/^0(px)?$/);
  for (const el of await page.locator(".ds-reveal").all()) {
    expect(await el.evaluate((n) => getComputedStyle(n).opacity)).toBe("1");
  }
});

test.describe("motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("content below the fold rises in when scrolled to", async ({ page }) => {
    await page.goto("/tools");
    const footerCol = page.getByRole("contentinfo").locator(".ds-reveal").first();
    await expect(footerCol).toHaveAttribute("data-armed", "");
    await footerCol.scrollIntoViewIfNeeded();
    await expect(footerCol).toHaveAttribute("data-in", "");
  });

  test("the theme toggle applies the dark tokens", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/methods");
    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(11, 16, 24)");
  });
});
