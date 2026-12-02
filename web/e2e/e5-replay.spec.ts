import { expect, test } from "@playwright/test";

import { expectAccessible, watchErrors } from "./helpers";

// E5 REPLAY: web/out served with no API (scripts/serve-static.mjs). Landing,
// Rush Control replay and Results render with no errors; every route shows its
// REPLAY state and passes axe. The data is the H 50,000 CI run (P8b): its
// numbers are checked against docs/results/ci by task verify:results, so here
// only the labels that name the run are asserted.

const ROUTES = [
  "/",
  "/event/?e=tatkal-chn-sbc",
  "/queue/?e=tatkal-chn-sbc",
  "/book/?e=tatkal-chn-sbc",
  "/checkout/?o=00000000-0000-0000-0000-000000000000",
  "/order/?o=00000000-0000-0000-0000-000000000000",
  "/control/",
  "/results/",
  "/how/",
];

// The /api/v1/healthz probe 404s on a static host by design; that is how REPLAY is detected.
const expected = (e: string) => /Failed to load resource.*404/.test(e);

for (const path of ROUTES) {
  test(`E5 replay ${path}`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(path);
    await expect(page.getByText("Replay", { exact: true }).first()).toBeVisible();
    if (path === "/") {
      await expect(page.getByRole("link", { name: /Proven on CI run 45967942970/ })).toBeVisible();
      await expect(page.getByRole("link", { name: /Open Rush Control/ })).toBeVisible();
    } else if (path === "/control/") {
      await expect(page.getByText(/Replay of CI run ci-45967942970-h-50000 · .* · commit 9bca062/)).toBeVisible();
      // Generator-bound headline: its latency is withheld, not drawn (ADR 0021).
      await expect(page.getByText("Latency isn't shown for this run")).toBeVisible();
      await expect(page.getByRole("slider", { name: "Replay position" })).toBeVisible();
      await page.getByRole("button", { name: "10×" }).click();
      await expect(page.getByRole("button", { name: "10×" })).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("button", { name: /Jump to Sold out/ }).click();
      await expect(page.getByText(/Sold out at T\+3:55/)).toBeVisible();
    } else if (path === "/results/") {
      await expect(page.getByRole("heading", { level: 1 })).toContainText("50,000 people, 500 seats, 0 sold twice");
      await expect(page.getByRole("table", { name: /Baseline matrix/ })).toContainText("46099890044");
      await expect(page.getByRole("table", { name: /Every CI run/ })).toContainText("45967942970");
      await expect(page.getByRole("table", { name: /Latency per size/ })).toContainText("H 30,000");
      await expect(page.locator(".recharts-surface").first()).toBeVisible();
    } else if (path === "/how/") {
      await expect(page.getByRole("img", { name: /SLUICE architecture/ })).toBeVisible();
    } else {
      await expect(page.getByText(/This is the replay site/)).toBeVisible();
    }
    await expectAccessible(page, `${path} (replay)`);
    expect(
      errors.filter((e) => !expected(e)),
      "console errors",
    ).toEqual([]);
  });
}

// Pre-delivery checklist (design-system/MASTER.md): responsive at 375, 768,
// 1024 and 1440 px with no horizontal page scroll. Wide tables scroll inside
// their own region, never the page.
for (const width of [375, 768, 1024, 1440]) {
  for (const path of ["/", "/control/", "/results/"]) {
    test(`E5 replay ${path} has no horizontal scroll at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await expect(page.getByText("Replay", { exact: true }).first()).toBeVisible();
      if (path === "/") await expect(page.getByRole("link", { name: /Proven on CI run/ })).toBeVisible();
      if (path === "/results/") await expect(page.getByRole("table", { name: /Every CI run/ })).toBeVisible();
      if (path === "/control/") await expect(page.getByRole("slider", { name: "Replay position" })).toBeVisible();
      const { scroll, client } = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(scroll, `${path} page width at ${width} px`).toBeLessThanOrEqual(client);
    });
  }
}
