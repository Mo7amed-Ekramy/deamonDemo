import { expect, test } from "@playwright/test";

test("4.1 progress is labelled sample and consistent with the ceiling", async ({ page }) => {
  await page.goto("/app");
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("daemon.agent.mode", "demo");
  });
  await page.reload();
  await page.getByRole("button", { name: "التقدم والتقرير", exact: true }).click();
  await expect(page.locator("body")).toContainText("بيانات عينة");
  await expect(page.locator("body")).toContainText(/5,000|٥٬٠٠٠/);
  await expect(page.locator("body")).toContainText(/3,500|٣٬٥٠٠/);
  await expect(page.locator("body")).toContainText("فيدباكك الاختياري");
});
