import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function resetWorkspace(page: Page) {
  await page.goto("/app");
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("daemon.agent.mode", "demo");
  });
  await page.reload();
}

async function kickoff(page: Page) {
  await page.locator("#project-message").fill(
    "Launch our autumn campaign with warm Egyptian Arabic captions",
  );
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.locator(".dc-activity li.is-done")).toHaveCount(5, {
    timeout: 20000,
  });
}

test.beforeEach(async ({ page }) => {
  await resetWorkspace(page);
});

test("1.2 progress bar is visible in every view and advances", async ({ page }) => {
  const progress = page.getByRole("navigation", { name: "Campaign progress" });
  await expect(progress).toBeVisible();
  await expect(progress.locator(".is-current")).toContainText("Brief");

  for (const name of [/Campaign map/, /Ad preview/, /Approvals/]) {
    await page.getByRole("button", { name }).click();
    await expect(progress).toBeVisible();
  }

  await page.getByRole("button", { name: /^Chat/ }).click();
  await kickoff(page);
  await expect(progress.locator(".is-current")).toContainText("Approval");
});

test("1.3 kickoff shows named roles finishing into real artifacts", async ({
  page,
}) => {
  await page.locator("#project-message").fill("Launch our autumn campaign");
  await page.getByRole("button", { name: "Send message" }).click();

  const activity = page.getByRole("region", { name: "Team activity" });
  await expect(activity).toBeVisible();
  await expect(activity).toContainText("Researcher");
  await expect(activity).toContainText("Writer");
  await expect(activity).toContainText("Designer");
  await expect(activity.locator("li.is-active")).not.toHaveCount(0);
  await expect(activity.locator("li.is-done")).toHaveCount(5, { timeout: 20000 });

  await page.getByRole("button", { name: /Approvals/ }).click();
  await expect(page.locator(".dc-approval-count")).toHaveText("4 waiting");
});

test("1.1 approvals are decided in place and the count updates everywhere", async ({
  page,
}) => {
  await kickoff(page);
  await page.getByRole("button", { name: /Approvals/ }).click();
  const count = page.locator(".dc-approval-count");
  await expect(count).toHaveText("4 waiting");

  const cards = page.locator(".dc-approval-list .dc-approval-card");
  await cards.first().getByRole("button", { name: /Approve/ }).click();
  await expect(count).toHaveText("3 waiting");

  await page
    .locator(".dc-approval-list .dc-approval-card")
    .first()
    .getByRole("button", { name: /Edit/ })
    .click();
  await page
    .locator(".dc-approval-edit textarea")
    .fill("A shorter, warmer line for the autumn launch");
  await page.getByRole("button", { name: "Save edit" }).click();
  await expect(
    page.getByText("A shorter, warmer line for the autumn launch"),
  ).toBeVisible();

  await page
    .locator(".dc-approval-list .dc-approval-card")
    .first()
    .getByRole("button", { name: /Reject/ })
    .click();
  await expect(count).toHaveText("2 waiting");
  await expect(page.locator(".dc-toolbar .dc-status-badge")).toHaveText(
    "In Review",
  );
  await expect(page.locator(".dc-toolbar .dc-tab-count")).toHaveText("2");
});

test("1.4 every AI reply has at least three working quick actions", async ({
  page,
}) => {
  const replies = page.locator(".dc-agent");
  expect(await replies.count()).toBeGreaterThan(0);
  for (const reply of await replies.all()) {
    expect(
      await reply.locator(".dc-quick-actions button").count(),
    ).toBeGreaterThanOrEqual(3);
  }
  await replies.first().getByRole("button", { name: "Make it shorter" }).click();
  await expect(page.getByText(/Tighter version/)).toBeVisible();
});

test("1.5 guided checklist ticks off and stays dismissed for the session", async ({
  page,
}) => {
  const checklist = page.getByRole("region", { name: "Try it yourself" });
  await expect(checklist).toBeVisible();
  await expect(checklist).toContainText("0 of 3 done");

  await kickoff(page);
  await expect(checklist).toContainText("1 of 3 done");

  await page.getByRole("button", { name: /^Chat/ }).click();
  await checklist.getByRole("button", { name: "See the ad" }).click();
  await page.getByRole("button", { name: /^Chat/ }).click();
  await expect(checklist).toContainText("2 of 3 done");

  await page.getByRole("button", { name: /Approvals/ }).click();
  await page
    .locator(".dc-approval-list .dc-approval-card")
    .first()
    .getByRole("button", { name: /Approve/ })
    .click();
  await page.getByRole("button", { name: /^Chat/ }).click();
  await expect(checklist).toContainText("3 of 3 done");

  await page.getByRole("button", { name: "Dismiss the guided checklist" }).click();
  await expect(checklist).toHaveCount(0);
  await page.reload();
  await expect(checklist).toHaveCount(0);
});

test("publishing completes the flow and reset restores the sample project", async ({
  page,
}) => {
  const progress = page.getByRole("navigation", { name: "Campaign progress" });
  await kickoff(page);
  await page.getByRole("button", { name: /Approvals/ }).click();

  for (let remaining = 4; remaining > 0; remaining--) {
    await page
      .locator(".dc-approval-list .dc-approval-card")
      .first()
      .getByRole("button", { name: /Approve/ })
      .click();
    await expect(page.locator(".dc-approval-count")).toHaveText(
      `${remaining - 1} waiting`,
    );
  }
  await page.getByRole("button", { name: "Publish campaign" }).click();
  await expect(page.locator(".dc-toolbar .dc-status-badge")).toHaveText(
    "Published",
  );
  await expect(progress.locator(".is-current")).toContainText("Published");

  await page.getByRole("button", { name: "Reset demo" }).click();
  await expect(progress.locator(".is-current")).toContainText("Brief");
  await expect(page.getByRole("region", { name: "Try it yourself" })).toBeVisible();
});
