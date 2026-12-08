import { expect, test } from "@playwright/test";

test.skip(
  process.env.DAEMON_LIVE_AGENT !== "1",
  "Set DAEMON_LIVE_AGENT=1 to exercise the real Gemini agent",
);

test("live agent returns a generated reply through the local proxy", async ({
  page,
}) => {
  await page.goto("/app");
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("daemon.agent.mode", "auto");
  });
  await page.reload();

  await expect(page.locator(".dc-agent-mode")).toHaveText("LIVE AI");
  const before = await page.locator(".dc-agent").count();
  await page
    .locator("#project-message")
    .fill("Make the ad copy shorter and warmer for the autumn launch.");
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(page.locator(".dc-agent")).toHaveCount(before + 1, {
    timeout: 30000,
  });
  await expect(page.locator(".dc-agent-error")).toHaveCount(0);
  await expect(page.locator(".dc-agent").last()).not.toContainText(
    "This local demo can add or remove",
  );
});
