import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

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

const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const PORT = Number(process.env.AGENT_PORT || 8787);

const SYSTEM = `You are the creative agent inside Daemon, a marketing workspace for Egyptian businesses and agencies.
You help plan and adjust an ad campaign. Reply in the language of the user's message; if the message is English but the campaign output language is Egyptian Arabic, reply in Egyptian Arabic.
Return ONLY a JSON object with this shape:
{
  "reply": string,
  "changes": array
}
"reply" must be at most 60 words and must describe what you actually changed or suggest one concrete next step.
Each item in "changes" must use exactly one of these forms:
{"kind":"budget","amount":number}
{"kind":"days","days":number}
{"kind":"language","language":"Egyptian Arabic"|"Arabic"|"English"}
{"kind":"reel","enabled":boolean}
{"kind":"copy","lines":string[]}
{"kind":"visual","description":string}
Use an empty "changes" array when nothing concrete was requested. Never claim ads were published, and never invent results or metrics.
Only change fields the user explicitly asked about. Keep the tone warm and local.`;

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

function validChanges(input) {
  if (!Array.isArray(input)) return [];
  const kinds = new Set([
    "budget",
    "days",
    "language",
    "reel",
    "copy",
    "visual",
  ]);
  return input.filter(
    (change) =>
      change &&
      typeof change === "object" &&
      kinds.has(change.kind) &&
      (change.kind !== "copy" ||
        (Array.isArray(change.lines) && change.lines.every((l) => typeof l === "string"))),
  );
}

async function generate(payload) {
  const context = {
    project: payload.project?.name,
    campaign: payload.project?.campaign,
    brief: payload.project?.brief,
    stage: payload.project?.stage,
    language: payload.project?.language,
    budget: payload.project?.budget,
    days: payload.project?.days,
    reel: payload.project?.reel,
    approvals: payload.project?.approvals,
  };
  const history = (payload.history || [])
    .slice(-8)
    .map((m) => `${m.role}: ${m.text}`)
    .join("\n");
  const prompt = `PROJECT CONTEXT\n${JSON.stringify(context)}\n\nRECENT CONVERSATION\n${history}\n\nUSER MESSAGE\n${payload.text}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 512,
          responseMimeType: "application/json",
        },
      }),
    },
  );
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Gemini API returned ${response.status}: ${detail.slice(0, 300)}`);
  }
  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  const parsed = JSON.parse(text);
  if (typeof parsed.reply !== "string") throw new Error("Agent reply was not text");
  return { reply: parsed.reply.slice(0, 1200), changes: validChanges(parsed.changes) };
}

createServer(async (request, response) => {
  if (request.method === "OPTIONS") return json(response, 204, {});
  if (request.url === "/api/health" && request.method === "GET")
    return json(response, 200, { live: Boolean(API_KEY), model: MODEL });
  if (request.url !== "/api/agent" || request.method !== "POST")
    return json(response, 404, { error: "Not found" });
  if (!API_KEY) return json(response, 503, { error: "No API key configured" });

  try {
    const payload = await readBody(request);
    if (typeof payload?.text !== "string" || !payload.text.trim())
      return json(response, 400, { error: "A message is required" });
    const result = await generate(payload);
    return json(response, 200, result);
  } catch (error) {
    return json(response, 502, {
      error: error instanceof Error ? error.message : "Agent request failed",
    });
  }
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Daemon agent proxy on http://127.0.0.1:${PORT} (model: ${MODEL})`);
});
