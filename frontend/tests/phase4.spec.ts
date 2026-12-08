import { expect, test } from "@playwright/test";

test("4.1 results unlock after publishing and are labelled sample data", async ({
  page,
}) => {
  await page.goto("/app");
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("daemon.agent.mode", "demo");
  });
  await page.reload();

  const resultsTab = page.getByRole("button", { name: /Results/ });
  await expect(resultsTab).toBeDisabled();

  await page.locator("#project-message").fill("Launch our autumn campaign");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.locator(".dc-activity li.is-done")).toHaveCount(5, {
    timeout: 20000,
  });

  await page.getByRole("button", { name: /Approvals/ }).click();
  for (let waiting = 4; waiting > 0; waiting--) {
    await page
      .locator(".dc-approval-list .dc-approval-card")
      .first()
      .getByRole("button", { name: /Approve/ })
      .click();
    await expect(page.locator(".dc-approval-count")).toHaveText(
      `${waiting - 1} waiting`,
    );
  }
  await page.getByRole("button", { name: "Publish campaign" }).click();
  await page.getByRole("button", { name: /View results/ }).click();

  await expect(page.locator(".dc-results-heading h2")).toContainText(
    "Autumn launch",
  );
  const metrics = page.locator(".dc-metrics article");
  await expect(metrics).toHaveCount(4);
  for (const metric of await metrics.all())
    await expect(metric).toContainText("Sample data");
  await expect(resultsTab).toBeEnabled();
});
