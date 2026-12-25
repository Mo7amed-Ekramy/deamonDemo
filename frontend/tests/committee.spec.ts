import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/app");
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("daemon.agent.mode", "demo");
  });
  await page.reload();
});

test("landing has no sales promises or extra channels", async ({ page }) => {
  await page.goto("/");
  const body = page.locator("body");
  await expect(body).not.toContainText("164%");
  await expect(body).not.toContainText("More sales");
  await expect(body).not.toContainText("TikTok");
  await expect(body).toContainText(/don.t promise/);
});

test("attack 1: draft posts cannot be approved or scheduled", async ({ page }) => {
  // New brand folder -> intake not done -> posts are draft.
  await page.getByRole("button", { name: "New brand" }).first().click();
  await page.getByRole("textbox", { name: "اسم البراند" }).fill("عيادة النور");
  await page.getByRole("button", { name: /ابدأ الأسئلة/ }).click();
  await page.getByRole("button", { name: "الموافقات" }).click();
  await expect(page.locator("body")).toContainText("لسه ما اتنتجش");
  await expect(page.getByRole("button", { name: /جدولة البوستات/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^موافقة$/ })).toHaveCount(0);
});

test("core flow + attacks 2 and 3: budget/edit after approval reset", async ({ page }) => {
  // Sample project: approve all posts (not ads).
  await page.getByRole("button", { name: "الموافقات" }).click();
  await page.getByRole("button", { name: /وافق على كل البوستات/ }).click();
  await expect(page.getByRole("button", { name: /جدولة البوستات المعتمدة/ })).toBeVisible();
  // Ad launch still separate and not launched by approve-all.
  await expect(page.locator("body")).toContainText("موافقة على إطلاق الإعلان");
  // Attack 3: edit approved copy -> back to review, schedule locked.
  await page.getByRole("button", { name: /عدّل \(هيرجع للمراجعة\)/ }).first().click();
  await page.locator(".dc-approval-edit textarea").first().fill("تبييض مضمون 100% من غير ألم");
  await page.getByRole("button", { name: "حفظ التعديل" }).click();
  await expect(page.locator("body")).toContainText("تبييض مضمون 100%");
  await expect(page.getByRole("button", { name: /جدولة البوستات المعتمدة/ })).toHaveCount(0);
  // Re-approve, then attack 2: budget change is a proposal; confirming resets.
  await page.getByRole("button", { name: /وافق على كل البوستات/ }).click();
  await expect(page.getByRole("button", { name: /جدولة البوستات المعتمدة/ })).toBeVisible();
  await page.getByRole("button", { name: "الشات" }).click();
  await page.locator("#project-message").fill("خلي الميزانية 900000");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.locator("body")).toContainText("اقتراح تغيير");
  await page.getByRole("button", { name: "تأكيد التغيير" }).click();
  await page.getByRole("button", { name: "الموافقات" }).click();
  await expect(page.getByRole("button", { name: /جدولة البوستات المعتمدة/ })).toHaveCount(0);
});

test("intake, assumptions, decision card walk", async ({ page }) => {
  await page.getByRole("button", { name: "New brand" }).first().click();
  await page.getByRole("textbox", { name: "اسم البراند" }).fill("مخبز الحي");
  await page.getByRole("button", { name: /ابدأ الأسئلة/ }).click();
  await expect(page.locator("body")).toContainText("بتبيع إيه بالظبط؟");
  await page.getByLabel(/بتبيع إيه/).fill("عيش وحلويات");
  await page.getByRole("button", { name: "التالي" }).click();
  await page.getByLabel(/بتبيع لمين/).fill("أهالي الحي في الجيزة");
  await page.getByRole("button", { name: "التالي" }).click();
  await page.getByRole("button", { name: "مش عارف / تخطي" }).click();
  await expect(page.locator("body")).toContainText("السقف الشهري");
  await page.getByRole("button", { name: /5,000/ }).first().click();
  await expect(page.locator("body")).toContainText("بطاقة القرار");
  await expect(page.locator("body")).toContainText("من السوق");
  await expect(page.locator("body")).toContainText("مش سعر نهائي");
  await page.getByRole("button", { name: /تأكيد بطاقة القرار/ }).first().click();
  await page.getByRole("button", { name: "الموافقات" }).click();
  await expect(page.locator("body")).toContainText("بوست 1");
  await expect(page.locator("body")).toContainText("فاضل 2 من 2");
});
