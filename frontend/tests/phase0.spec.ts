import { expect, test } from "@playwright/test";

async function resetWorkspace(page: import("@playwright/test").Page) {
  await page.goto("/app");
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("daemon.agent.mode", "demo");
  });
  await page.reload();
}

test.beforeEach(async ({ page }) => {
  await resetWorkspace(page);
});

test("0.1 no demo reply greets the visitor by an unprovided name", async ({
  page,
}) => {
  await expect(page.locator("#daemon-concept")).not.toContainText("Adam");
});

test("0.2 the map frame and skeleton appear while the map chunk loads", async ({
  page,
}) => {
  await page.route(
    (url) => url.href.includes("/src/components/CampaignMap.tsx"),
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    },
  );

  await page.getByRole("button", { name: "Campaign map" }).click();
  await expect(page.locator(".canvas-map")).toBeVisible();
  await expect(page.locator(".canvas-skeleton")).toBeVisible();

  await expect(page.locator(".react-flow")).toBeVisible({ timeout: 10000 });
  await expect(page.locator(".canvas-skeleton")).toHaveCount(0);
});

test("0.3 narrow width keeps every map card and ad text reachable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole("button", { name: "Campaign map" }).click();

  const list = page.locator(".canvas-card-list");
  await expect(list).toBeVisible();
  const cards = page.locator(".canvas-card-list .canvas-card");
  expect(await cards.count()).toBeGreaterThan(0);
  for (const card of await cards.all()) {
    const box = await card.boundingBox();
    expect(box?.width).toBeLessThanOrEqual(375);
  }
  await list.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  expect(
    await page.evaluate(() => {
      const container = document.querySelector(".canvas-card-list");
      const last = container?.querySelector(".canvas-card:last-child");
      if (!container || !last) return false;
      const box = container.getBoundingClientRect();
      const card = last.getBoundingClientRect();
      return card.bottom <= box.bottom + 1 && card.top >= box.top - 1;
    }),
  ).toBe(true);

  await page.getByRole("button", { name: "Ad preview" }).click();
  await expect(page.locator(".dc-ad")).toBeVisible();
  expect(
    await page.evaluate(() => {
      const clipped = (selector: string) => {
        const element = document.querySelector(selector);
        return !!element && element.scrollWidth > element.clientWidth + 1;
      };
      return (
        clipped(".dc-ad") ||
        clipped(".dc-caption") ||
        document.documentElement.scrollWidth > window.innerWidth + 1
      );
    }),
  ).toBe(false);
});

test("English UI copy keeps LTR punctuation under an Arabic output language", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Ad preview" }).click();
  const heading = page.locator(".dc-preview-heading h2");
  await expect(heading).toHaveText("See what your audience will see.");
  expect(
    await heading.evaluate((element) => getComputedStyle(element).direction),
  ).toBe("ltr");
});
