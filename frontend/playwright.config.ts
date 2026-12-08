import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  timeout: 45000,
  use: {
    baseURL: "http://127.0.0.1:5173",
    viewport: { width: 1440, height: 1000 },
    screenshot: "only-on-failure",
    launchOptions: process.env.DAEMON_BROWSER_PATH
      ? { executablePath: process.env.DAEMON_BROWSER_PATH }
      : {},
  },
  webServer: {
    command: "npm run dev",
    url: "http://127.0.0.1:5173",
    reuseExistingServer: true,
    // E2E uses the deterministic scripted agent unless DAEMON_LIVE_AGENT=1 is set.
    env:
      process.env.DAEMON_LIVE_AGENT === "1" ? {} : { VITE_LIVE_AGENT: "0" },
  },
});
