import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createAgent } from "./agent-core.mjs";

const here = dirname(fileURLToPath(import.meta.url));

function loadLocalEnv() {
  try {
    const text = readFileSync(resolve(here, "..", ".env.local"), "utf8");
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!match) continue;
      const [, key, raw] = match;
      const value =
        raw.startsWith('"') && raw.endsWith('"')
          ? raw.slice(1, -1)
          : raw.startsWith("'") && raw.endsWith("'")
            ? raw.slice(1, -1)
            : raw;
      if (!process.env[key]) process.env[key] = value;
    }
  } catch {
    // No .env.local: the demo falls back to its scripted agent.
  }
}
loadLocalEnv();

const agent = createAgent();
const PORT = Number(process.env.AGENT_PORT || 8787);

function json(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  response.end(JSON.stringify(body));
}

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  return text ? JSON.parse(text) : {};
}

createServer(async (request, response) => {
  if (request.method === "OPTIONS") return json(response, 204, {});
  if (request.url === "/api/health" && request.method === "GET")
    return json(response, 200, agent.health());
  if (request.url !== "/api/agent" || request.method !== "POST")
    return json(response, 404, { error: "Not found" });
  if (!agent.provider) return json(response, 503, { error: "No API key configured" });

  try {
    const payload = await readBody(request);
    if (typeof payload?.text !== "string" || !payload.text.trim())
      return json(response, 400, { error: "A message is required" });
    return json(response, 200, await agent.generate(payload));
  } catch (error) {
    return json(response, 502, {
      error: error instanceof Error ? error.message : "Agent request failed",
    });
  }
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Daemon agent proxy on http://127.0.0.1:${PORT} (provider: ${agent.provider || "none"}, model: ${agent.model})`);
});
