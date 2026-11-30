/**
 * Records a product demo video of the Daemon frontend.
 *
 *   1. Start the dev server:   npm run dev
 *   2. Record:                 node scripts/record-demo.mjs
 *
 * Output: ../demo-video/daemon-demo.mp4 (and the raw .webm).
 * Optional env: DEMO_BASE (default http://127.0.0.1:5173),
 *               DAEMON_BROWSER_PATH (a local Chrome/Edge executable).
 */
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, renameSync, existsSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(here, "../../demo-video");
const RAW_DIR = join(OUT_DIR, "raw");
const BASE = process.env.DEMO_BASE || "http://127.0.0.1:5173";
const W = 1920;
const H = 1080;

mkdirSync(RAW_DIR, { recursive: true });

/* ---------- On-page overlay: cursor, click ripple, captions, title cards ---------- */
const overlay = () => {
  const css = `
  #demo-cursor{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:26px;height:26px;
    transform:translate(var(--x,960px),var(--y,540px));filter:drop-shadow(0 3px 6px rgba(0,0,0,.55));transition:opacity .3s}
  #demo-ripple{position:fixed;z-index:2147483646;pointer-events:none;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;
    border:2px solid #ed3547;opacity:0}
  #demo-ripple.go{animation:demoRipple .55s ease-out}
  @keyframes demoRipple{from{transform:scale(.3);opacity:1}to{transform:scale(1.5);opacity:0}}
  #demo-caption{position:fixed;left:50%;bottom:54px;z-index:2147483645;pointer-events:none;display:flex;align-items:center;gap:14px;
    padding:16px 28px;border-radius:999px;background:rgba(16,13,14,.82);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.12);
    color:#fff;font:600 26px/1.2 "Segoe UI",Arial,sans-serif;letter-spacing:-.3px;box-shadow:0 20px 60px rgba(0,0,0,.45);
    transform:translate(-50%,20px);opacity:0;transition:opacity .45s,transform .45s}
  #demo-caption.on{opacity:1;transform:translate(-50%,0)}
  #demo-caption i{width:10px;height:10px;border-radius:50%;background:#ed3547;box-shadow:0 0 0 6px rgba(237,53,71,.25)}
  #demo-caption small{font-weight:400;font-size:20px;color:rgba(255,255,255,.7)}
  #demo-title{position:fixed;inset:0;z-index:2147483644;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;
    background:radial-gradient(ellipse at 50% 40%,#3a1219,#100d0e 65%);color:#fff;font-family:"Segoe UI",Arial,sans-serif;
    opacity:0;pointer-events:none;transition:opacity .6s}
  #demo-title.on{opacity:1}
  #demo-title .logo{display:flex;align-items:center;gap:14px;font-size:64px;font-weight:700;letter-spacing:-2px}
  #demo-title .logo b{width:20px;height:20px;border-radius:50%;background:#ed3547}
  #demo-title h1{margin:0;font-size:92px;font-weight:700;letter-spacing:-4px;line-height:1.02;text-align:center}
  #demo-title h1 span{color:#ed3547}
  #demo-title p{margin:0;font-size:28px;color:rgba(255,255,255,.7)}`;
  const mount = () => {
    if (document.getElementById("demo-cursor")) return;
    const style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
    const cursor = document.createElement("div");
    cursor.id = "demo-cursor";
    cursor.innerHTML =
      '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2.5l15.5 9.2-6.9 1.4 3.9 7.3-2.9 1.5-3.9-7.3-5 4.6z" fill="#fff" stroke="#100d0e" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    const ripple = document.createElement("div");
    ripple.id = "demo-ripple";
    const caption = document.createElement("div");
    caption.id = "demo-caption";
    const title = document.createElement("div");
    title.id = "demo-title";
    document.body.append(cursor, ripple, caption, title);
    const saved = JSON.parse(sessionStorage.getItem("demo-pos") || "null");
    if (saved) {
      cursor.style.setProperty("--x", saved.x + "px");
      cursor.style.setProperty("--y", saved.y + "px");
    }
    addEventListener("mousemove", (e) => {
      cursor.style.setProperty("--x", e.clientX + "px");
      cursor.style.setProperty("--y", e.clientY + "px");
      sessionStorage.setItem("demo-pos", JSON.stringify({ x: e.clientX, y: e.clientY }));
    }, true);
    addEventListener("mousedown", (e) => {
      ripple.style.left = e.clientX + "px";
      ripple.style.top = e.clientY + "px";
      ripple.classList.remove("go");
      void ripple.offsetWidth;
      ripple.classList.add("go");
    }, true);
  };
  window.__demo = {
    caption(text, sub) {
      const el = document.getElementById("demo-caption");
      if (!el) return;
      if (!text) return el.classList.remove("on");
      el.innerHTML = `<i></i><span>${text}</span>${sub ? `<small>${sub}</small>` : ""}`;
      el.classList.add("on");
    },
    title(html) {
      const el = document.getElementById("demo-title");
      if (!el) return;
      document.getElementById("demo-cursor").style.opacity = html ? "0" : "1";
      if (!html) return el.classList.remove("on");
      el.innerHTML = html;
      el.classList.add("on");
    },
    titleInstant(html) {
      const el = document.getElementById("demo-title");
      document.getElementById("demo-cursor").style.opacity = "0";
      el.style.transition = "none";
      el.innerHTML = html;
      el.classList.add("on");
      void el.offsetWidth;
      el.style.transition = "";
    },
  };
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
};

/* ---------- Helpers ---------- */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mouse = { x: W / 2, y: H / 2 };

async function glide(page, x, y, ms = 700) {
  const steps = Math.max(10, Math.round(ms / 28));
  const from = { ...mouse };
  const start = Date.now();
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    await page.mouse.move(from.x + (x - from.x) * e, from.y + (y - from.y) * e);
    // keep the glide close to `ms` regardless of how fast each move returns
    const ahead = (ms * i) / steps - (Date.now() - start);
    if (ahead > 0) await wait(ahead);
  }
  mouse = { x, y };
}

async function pointAt(page, locator, ms) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  await glide(page, box.x + box.width / 2, box.y + box.height / 2, ms);
}

async function clickOn(page, locator, ms = 700) {
  await pointAt(page, locator, ms);
  await wait(160);
  await page.mouse.down();
  await wait(90);
  await page.mouse.up();
  await wait(250);
}

async function typeInto(page, locator, text, delay = 45) {
  await clickOn(page, locator);
  await locator.pressSequentially(text, { delay });
}

async function scrollTo(page, target, ms = 1400, center = false) {
  await page.evaluate(
    ({ target, ms, center }) =>
      new Promise((done) => {
        const el = typeof target === "string" ? document.querySelector(target) : null;
        const r = el?.getBoundingClientRect();
        const to = !el
          ? target
          : center
            ? r.top + scrollY - Math.max(20, (innerHeight - r.height) / 2) + 20
            : r.top + scrollY - 70;
        const from = scrollY;
        const start = performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - start) / ms);
          const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          scrollTo(0, from + (to - from) * e);
          t < 1 ? requestAnimationFrame(step) : done();
        };
        requestAnimationFrame(step);
      }),
    { target, ms, center },
  );
}

const caption = (page, text, sub) => page.evaluate(([t, s]) => window.__demo.caption(t, s), [text, sub]);
const title = (page, html) => page.evaluate((h) => window.__demo.title(h), html);

/* ---------- Record ---------- */
const browser = await chromium.launch(
  process.env.DAEMON_BROWSER_PATH ? { executablePath: process.env.DAEMON_BROWSER_PATH } : {},
);
const context = await browser.newContext({
  viewport: { width: W, height: H },
  recordVideo: { dir: RAW_DIR, size: { width: W, height: H } },
});
const recordStart = Date.now();
await context.addInitScript(overlay);
await context.addInitScript(() => localStorage.setItem("daemon.theme", "dark"));
const page = await context.newPage();

await page.goto(BASE + "/");
await page.evaluate(() =>
  window.__demo.titleInstant(
    '<div class="logo"><b></b>daemon</div><h1>One chat.<br><span>Real growth.</span></h1><p>Your AI marketing team · Built for Egypt</p>',
  ),
);
const introAt = (Date.now() - recordStart) / 1000;
await page.mouse.move(mouse.x, mouse.y);
await wait(3000);
await title(page, "");
await wait(700);

// 1 · Hero
await caption(page, "Meet Daemon", "your AI marketing team");
await glide(page, 1240, 520, 1400);
await wait(3200);
await caption(page, "Send one message…");
await wait(4200);
await caption(page, "…and watch your sales grow", "sample results");
await wait(4200);

// 2 · Channels + how it works
await caption(page, "");
await scrollTo(page, ".hm-channels", 1500);
await caption(page, "Reach customers wherever they scroll");
await wait(2600);
await scrollTo(page, "#product", 1400);
await caption(page, "Three steps. Real results.");
await wait(1200);
for (const i of [0, 1, 2]) {
  await pointAt(page, page.locator(".hm-step").nth(i), 600);
  await wait(650);
}
await wait(500);

// 3 · Workspace replay on the home page
await caption(page, "");
await scrollTo(page, "#workspace .hm-browser", 1600, true);
await caption(page, "See your campaign before it goes live");
await glide(page, 1500, 700, 900);
await wait(6500);
await caption(page, "Chat · campaign map · creative preview", "all connected");
await wait(6000);

// 4 · Services, pricing, CTA → sign-up
await caption(page, "");
await scrollTo(page, "#services", 1400);
await caption(page, "Everything your marketing needs");
await wait(2000);
await scrollTo(page, "#pricing", 1400);
await caption(page, "Plans for businesses and agencies");
await wait(1900);
await scrollTo(page, ".hm-cta-wrap", 1500);
await caption(page, "Your next customers are one message away");
await wait(1400);
await clickOn(page, page.locator(".hm-cta-input"), 900);
await page.waitForURL(/\/signup/);
await wait(900);

// 5 · Sign-up: choose a workspace, then create the account
await caption(page, "Pick your workspace");
await pointAt(page, page.getByRole("button", { name: /^Continue as Business/ }), 800);
await wait(900);
await clickOn(page, page.getByRole("button", { name: /^Continue as Agency/ }), 800);
await wait(900);
await caption(page, "Set up in a minute");
await typeInto(page, page.locator("#organization"), "North Studio");
await typeInto(page, page.locator("#email"), "hello@northstudio.eg", 35);
await typeInto(page, page.locator("#password"), "growth-2026", 40);
await typeInto(page, page.locator("#confirm"), "growth-2026", 40);
await clickOn(page, page.getByRole("button", { name: "Create account" }));
await wait(1600);
await clickOn(page, page.getByRole("link", { name: "Open demo workspace" }));
await page.waitForURL(/\/app/);
await wait(1500);

// 6 · The real workspace: ask for a change in chat
await caption(page, "This is the real workspace");
await wait(1800);
await caption(page, "Ask for anything in plain words");
await typeInto(page, page.getByLabel("Message the agent about this project"), "Add a 15-second product reel with a voiceover", 42);
await wait(300);
await clickOn(page, page.getByRole("button", { name: "Send message", exact: true }), 500);
await wait(2600);
await caption(page, "The whole plan updates — instantly", "shared plan v2");
await wait(2600);

// 7 · Campaign map → product reel → storyboard preview
const views = page.getByRole("navigation", { name: "Campaign views" });
await caption(page, "Everything, connected on one map");
await clickOn(page, views.getByRole("button", { name: "Campaign map" }));
await wait(2200);
await clickOn(page, page.getByRole("button", { name: /Product reel 15s storyboard/ }), 900);
await wait(2000);
await caption(page, "See exactly what your audience will see");
await clickOn(page, page.getByRole("button", { name: "Preview storyboard" }));
await wait(2000);
for (const scene of [/^5–10s/, /^10–15s/]) {
  await clickOn(page, page.getByRole("button", { name: scene }), 600);
  await wait(1700);
}

// 8 · Approve
await caption(page, "You approve. Daemon gets to work.");
await clickOn(page, views.getByRole("button", { name: "Campaign map" }));
await wait(1200);
await clickOn(page, page.locator(".canvas-card-project .canvas-card-content"), 800);
await wait(1100);
await clickOn(page, page.getByRole("button", { name: "Approve plan v2" }), 800);
await wait(2600);

// 9 · Outro
await caption(page, "");
await title(
  page,
  '<div class="logo"><b></b>daemon</div><h1>Your next customers are<br><span>one message away.</span></h1><p>One chat. Real growth.</p>',
);
await wait(3600);

const video = page.video();
await context.close();
await browser.close();

/* ---------- Encode to MP4 (H.264) ---------- */
const raw = await video.path();
const webm = join(OUT_DIR, "daemon-demo.webm");
if (existsSync(webm)) rmSync(webm);
renameSync(raw, webm);
const mp4 = join(OUT_DIR, "daemon-demo.mp4");
const ffmpeg = execFileSync("python", ["-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"])
  .toString()
  .trim();
execFileSync(ffmpeg, [
  "-y",
  "-ss", Math.max(0, introAt - 0.1).toFixed(2),
  "-i", webm,
  "-vf", "fps=30,format=yuv420p",
  "-c:v", "libx264",
  "-preset", "slow",
  "-crf", "18",
  "-movflags", "+faststart",
  mp4,
], { stdio: "inherit" });
rmSync(RAW_DIR, { recursive: true, force: true });
rmSync(webm, { force: true });
console.log("\nSaved:", mp4);
