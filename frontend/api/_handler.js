import { createAgent } from "../server/agent-core.mjs";

const agent = createAgent();

function headers(response) {
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function send(response, status, body) {
  headers(response);
  response.status(status).json(body);
}

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  return text ? JSON.parse(text) : {};
}

export function healthHandler(request, response) {
  if (request.method === "OPTIONS") return send(response, 204, {});
  return send(response, 200, agent.health());
}

export async function agentHandler(request, response) {
  if (request.method === "OPTIONS") return send(response, 204, {});
  if (request.method !== "POST") return send(response, 405, { error: "Method not allowed" });
  if (!agent.provider) return send(response, 503, { error: "No API key configured" });

  try {
    const payload = await readBody(request);
    if (typeof payload?.text !== "string" || !payload.text.trim())
      return send(response, 400, { error: "A message is required" });
    return send(response, 200, await agent.generate(payload));
  } catch (error) {
    return send(response, 502, {
      error: error instanceof Error ? error.message : "Agent request failed",
    });
  }
}
