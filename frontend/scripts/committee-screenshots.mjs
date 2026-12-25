import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import fs from "node:fs";

const out = new URL("../../screenshots/", import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });
const server = spawn("npm", ["run", "dev", "--", "--port", "5174"], {
  cwd: new URL("..", import.meta.url).pathname,
  env: { ...process.env, VITE_LIVE_AGENT: "0" },
  stdio: "ignore",
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  for (let i = 0; i < 40; i++) {
    try { if ((await fetch("http://127.0.0.1:5174/")).ok) break; } catch {}
    await wait(500);
  }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const shot = async (name) => { await wait(700); await page.screenshot({ path: out + name }); console.log(name); };
  await page.goto("http://127.0.0.1:5174/");
  await shot("01-landing.png");
  await page.goto("http://127.0.0.1:5174/signup");
  await shot("02-signup-business.png");
  await page.goto("http://127.0.0.1:5174/app");
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem("daemon.agent.mode", "demo"); });
  await page.reload(); await wait(800);
  await shot("03-intake-assumptions-decision.png");
  await page.getByRole("button", { name: "الموافقات" }).click();
  await shot("04-approvals-ad-launch.png");
  await page.getByRole("button", { name: /وافق على كل البوستات/ }).click();
  await page.getByRole("button", { name: /جدولة البوستات/ }).click();
  await page.getByRole("button", { name: /موافقة على إطلاق الإعلان/ }).click();
  await shot("05-scheduled-launched-evaluations.png");
  await page.getByRole("button", { name: "التقدم والتقرير", exact: true }).click();
  await shot("06-progress-report.png");
  await page.getByRole("button", { name: "معاينة البوست" }).click();
  await shot("07-post-preview.png");
  await browser.close();
} finally {
  server.kill("SIGTERM");
}
