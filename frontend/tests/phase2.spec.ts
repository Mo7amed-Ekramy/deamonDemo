import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function resetToPreview(page: Page) {
  await page.goto("/app");
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("daemon.agent.mode", "demo");
  });
  await page.reload();
  await page.getByRole("button", { name: "معاينة البوست" }).click();
}

test.beforeEach(async ({ page }) => {
  await resetToPreview(page);
});

test("2.1 editing copy and image updates the mockup without a reload", async ({
  page,
}) => {
  const headline = page.getByRole("textbox", { name: "Headline" });
  await headline.fill("Fresh autumn line");
  await expect(page.locator(".dc-ad-title")).toHaveText("Fresh autumn line");
  await headline.blur();

  await page
    .getByRole("combobox", { name: "Visual style" })
    .selectOption("cup-night");
  await expect(page.locator(".dc-ad")).toHaveClass(/dc-ad-cup-night/);

  await page.getByRole("button", { name: "Story" }).click();
  await expect(page.locator(".dc-ad")).toHaveAttribute(
    "style",
    /aspect-ratio: 9 \/ 16/,
  );
});

test("2.2 regenerate keeps the old version and picking one updates every view", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Compare versions" }).click();
  const headlineColumn = page.locator(".dc-versions-grid > div").first();
  await expect(headlineColumn.locator("li")).toHaveCount(1);

  await page.getByRole("button", { name: "Regenerate headline" }).click();
  await expect(headlineColumn.locator("li")).toHaveCount(2);
  await expect(page.locator(".dc-ad-title")).toContainText("Make room.");

  await headlineColumn.locator("li").first().click();
  await expect(page.locator(".dc-ad-title")).toContainText("A little pause.");

  await page.getByRole("button", { name: /خريطة الحملة/ }).click();
  await page.locator(".canvas-card-copy .canvas-card-content").click();
  await expect(page.locator(".canvas-inspector")).toContainText(
    "A little pause.",
  );

  await page.getByRole("button", { name: /الموافقات/ }).click();
  const copyCard = page
    .locator(".dc-approval-card")
    .filter({ hasText: "Ad copy" });
  await expect(copyCard).toContainText("A little pause.");
});
