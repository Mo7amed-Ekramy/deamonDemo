# Daemon demo

A marketing workspace for businesses and agencies, with project conversations, a shared campaign plan, a campaign map, and creative previews.

[Open the demo](https://daemon-frontend-nine.vercel.app/)

## Run locally

Use Node.js 22.12 or newer.

```sh
cd frontend
npm ci
npm run dev
```

Open http://127.0.0.1:5173/.

## Build and test

Run these commands from `frontend`.

```sh
npm run build
npx playwright install chromium
npm run test:e2e
```

## Deploy on Vercel

Set the project root directory to `frontend` and use the Vite framework preset. The build command is `npm run build` and the output directory is `dist`.

This frontend demo stores workspace data in the browser. By default, agent responses, approvals, and publishing are simulated with sample data.

## Live AI agent (optional)

You can replace the simulated replies with real model responses through a small local proxy. The key stays on the proxy, never in the browser.

**Recommended: OpenCode Console models**

1. Sign in at https://opencode.ai/console, add credits (or subscribe to OpenCode Go), and create a personal API key under **API keys** (`oc_sk_...`).
2. Add it to `frontend/.env.local` as `OPENCODE_API_KEY=...` (the file is gitignored). Optionally set `OPENCODE_MODEL` — it defaults to `gpt-6-luna`. Paid models are required for external clients; free-tier models only work inside OpenCode.
3. Start the proxy in one terminal: `npm run agent` from `frontend`.
4. Start the app in another: `npm run dev` from `frontend`.

**Alternative: Gemini fallback**

If `OPENCODE_API_KEY` is not set, the proxy uses `GEMINI_API_KEY` from `frontend/.env.local` (create a key at https://aistudio.google.com/apikey, optional `GEMINI_MODEL` override).

The workspace header shows **LIVE AI** when the proxy is connected and **DEMO DATA** otherwise. Click that badge to switch between the live agent and the scripted demo at any time.

The same API is also deployed as Vercel serverless functions at `/api/agent` and `/api/health`. To enable the live agent on the hosted demo, set `OPENCODE_API_KEY` (and optionally `OPENCODE_MODEL`) in the project's Vercel environment variables and redeploy. Without a key, the hosted demo stays on the scripted agent.

The live agent can adjust budget, duration, output language, reel, copy and visual direction. It cannot publish ads or invent results. If the API is unavailable or rate-limited, the demo falls back to the scripted agent.

### Tests

`npm run test:e2e` always uses the deterministic scripted agent, so it never depends on the network. To exercise the real agent once, with the proxy running:

```sh
DAEMON_LIVE_AGENT=1 npm run test:e2e -- tests/live-agent.spec.ts
```

