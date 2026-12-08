import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function reset(page: Page) {
  await page.goto("/app");
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("daemon.agent.mode", "demo");
  });
  await page.reload();
}

async function kickoff(page: Page) {
  await page.locator("#project-message").fill("Launch our autumn campaign");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.locator(".dc-activity li.is-done")).toHaveCount(5, {
    timeout: 20000,
  });
}

test.beforeEach(async ({ page }) => {
  await reset(page);
});

test("3.1 map cards use one status language and decide in place", async ({
  page,
}) => {
  await kickoff(page);
  await page.getByRole("button", { name: /Campaign map/ }).click();

  const card = page.locator(".canvas-card-copy");
  await expect(card.locator(".dc-status-badge")).toHaveText("In Review");
  await card.locator(".canvas-card-content").click();

  const decision = page.locator(".dc-card-decision");
  await expect(decision).toContainText("In Review");
  await decision.locator("textarea").fill("A warmer, shorter line");
  await decision.getByRole("button", { name: "Approve this item" }).click();
  await expect(card.locator(".dc-status-badge")).toHaveText("Approved");
  await expect(page.locator(".dc-toolbar .dc-status-badge")).toHaveText(
    "In Review",
  );
});

test("3.2 client switcher changes the whole workspace", async ({ page }) => {
  const switcher = page.getByRole("combobox", { name: "Switch client" });
  await expect(switcher).toHaveValue("morrow-coffee");

  await switcher.selectOption("nile-bites");
  await expect(page.locator(".chat-project-name")).toHaveText("Nile Bites");
  await expect(switcher).toHaveValue("nile-bites");
  await page.getByRole("button", { name: /Approvals/ }).click();
  await expect(page.locator(".dc-approval-count")).toHaveText("0 waiting");

  await switcher.selectOption("morrow-coffee");
  await expect(page.locator(".chat-project-name")).toHaveText("Morrow Coffee");
});
