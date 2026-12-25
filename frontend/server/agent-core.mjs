export const SYSTEM = `You are the main model inside Daemon, a managed marketing service for Egyptian direct businesses first (agencies later), Facebook and Instagram only at launch.
You are the only model connected to the client. Handle marketing/campaign and account/billing questions only; politely decline and redirect anything else.
Reply in the language of the user message; Egyptian Arabic when the campaign language is Egyptian Arabic.
Return ONLY JSON: {"reply": string, "changes": array}. Reply at most 60 words.
Changes are PROPOSALS the owner confirms before anything applies; never say a change already applied. Forms:
{"kind":"budget","amount":number} means the all-inclusive monthly ceiling including ads, management, production and tax, never an ad budget alone.
{"kind":"days","days":number}
{"kind":"language","language":"Egyptian Arabic"|"Arabic"|"English"}
{"kind":"reel","enabled":boolean} — video is extra work priced and approved before production; do not add it silently.
{"kind":"copy","lines":string[]}
{"kind":"visual","description":string}
Never claim publishing, ad launch, sales, or results. No guaranteed sales. You have no access to the client website, messages, or purchases. Never invent prices, offers, facts, or sources. Approve-all never launches ads; ad launch needs its own approval.`;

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

function parseResult(text) {
  // Free models sometimes wrap the JSON in a code fence despite
  // response_format, so unwrap before parsing.
  const cleaned = String(text || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("Agent reply was not JSON");
    parsed = JSON.parse(cleaned.slice(start, end + 1));
  }
  if (typeof parsed.reply !== "string") throw new Error("Agent reply was not text");
  return { reply: parsed.reply.slice(0, 1200), changes: validChanges(parsed.changes) };
}

// Free fallbacks for OpenRouter, tried in order when the primary free model
// is rate-limited upstream (429). Every entry must end in ":free" so a
// fallback can never bill the account. All of these listed structured
// (JSON) output support in OpenRouter's catalog on 2026-12-22. Override
// with OPENROUTER_FALLBACK_MODELS (comma-separated, ":free" ids only)
// when the free catalog changes.
export const OPENROUTER_FREE_FALLBACKS = [
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3.5-super-vl:free",
];

function openRouterModels(primary, fallbacks) {
  // The free router already picks an available free model per request.
  if (primary === "openrouter/free") return [primary];
  // An explicitly configured paid model stays a single-model request:
  // silently falling back from it could change cost or quality.
  if (!primary.endsWith(":free")) return null;
  // OpenRouter rejects a "models" array with more than 3 items (400),
  // so the primary plus at most two fallbacks ever go out.
  return [...new Set([primary, ...fallbacks])].slice(0, 3);
}

export function createAgent({
  provider: explicitProvider,
  model: explicitModel,
  generateText,
  openrouterApiKey = process.env.OPENROUTER_API_KEY,
  openrouterModel = process.env.OPENROUTER_MODEL || "z-ai/glm-5.3:free",
  openrouterFallbackModels = process.env.OPENROUTER_FALLBACK_MODELS
    ? process.env.OPENROUTER_FALLBACK_MODELS.split(",")
        .map((id) => id.trim())
        .filter((id) => id.endsWith(":free"))
    : OPENROUTER_FREE_FALLBACKS,
  opencodeApiKey = process.env.OPENCODE_API_KEY,
  opencodeModel = process.env.OPENCODE_MODEL || "gpt-6-luna",
  geminiApiKey = process.env.GEMINI_API_KEY,
  geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
} = {}) {
  const provider =
    explicitProvider ??
    (openrouterApiKey
      ? "openrouter"
      : opencodeApiKey
        ? "opencode"
        : geminiApiKey
          ? "gemini"
          : null);
  const model =
    explicitModel ??
    (provider === "openrouter"
      ? openrouterModel
      : provider === "opencode"
        ? opencodeModel
        : geminiModel);
  const run =
    generateText ??
    (provider === "openrouter"
      ? generateWithOpenRouter
      : provider === "opencode"
        ? generateWithOpenCode
        : provider === "gemini"
          ? generateWithGemini
          : null);

  async function generateWithOpenRouter(prompt) {
    const models = openRouterModels(openrouterModel, openrouterFallbackModels);
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openrouterApiKey}`,
          "Content-Type": "application/json",
          "X-OpenRouter-Title": "Daemon",
        },
        body: JSON.stringify({
          // "models" is OpenRouter's fallback array: it tries each model
          // in order on rate limits or provider downtime. All entries are
          // ":free", so whichever answers costs nothing.
          ...(models ? { models } : { model: openrouterModel }),
          messages: [
            { role: "system", content: SYSTEM },
            { role: "user", content: prompt },
          ],
          temperature: 0.7,
          // Reasoning tokens count toward max_tokens, and the default
          // free model reasons at maximum effort unless told otherwise.
          // Low effort keeps demo replies fast and leaves room for JSON.
          reasoning: { effort: "low", exclude: true },
          max_tokens: 1024,
          response_format: { type: "json_object" },
        }),
      },
    );
    if (!response.ok) {
      const detail = await response.text();
      // Keep the raw provider error in the server log, not in the demo UI.
      console.error(`OpenRouter API returned ${response.status}: ${detail.slice(0, 300)}`);
      throw new Error(
        response.status === 429
          ? "Live agent is busy right now (free-model rate limit)"
          : response.status === 401 || response.status === 403
            ? "Live agent key was rejected"
            : "Live agent is unavailable right now",
      );
    }
    const data = await response.json();
    return parseResult(data?.choices?.[0]?.message?.content || "");
  }

  async function generateWithOpenCode(prompt) {
    const response = await fetch(
      "https://opencode.ai/inference/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${opencodeApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: opencodeModel,
          messages: [
            { role: "system", content: SYSTEM },
            { role: "user", content: prompt },
          ],
          temperature: 0.7,
          max_tokens: 512,
          response_format: { type: "json_object" },
        }),
      },
    );
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`OpenCode API returned ${response.status}: ${detail.slice(0, 300)}`);
    }
    const data = await response.json();
    return parseResult(data?.choices?.[0]?.message?.content || "");
  }

  async function generateWithGemini(prompt) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiApiKey,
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
    return parseResult(text);
  }

  function health() {
    return {
      live: Boolean(provider),
      model,
      provider,
      ...(provider === "openrouter"
        ? {
            models:
              openRouterModels(openrouterModel, openrouterFallbackModels) ?? [
                openrouterModel,
              ],
          }
        : {}),
    };
  }

  async function generate(payload) {
    const context = {
      project: payload.project?.name,
      campaign: payload.project?.campaign,
      brief: payload.project?.brief,
      stage: payload.project?.stage,
      language: payload.project?.language,
      monthlyCeilingIncludingAdsManagementProductionTax: payload.project?.budget,
      days: payload.project?.days,
      reel: payload.project?.reel,
      approvals: payload.project?.approvals,
    };
    const history = (payload.history || [])
      .slice(-8)
      .map((m) => `${m.role}: ${m.text}`)
      .join("\n");
    const prompt = `PROJECT CONTEXT\n${JSON.stringify(context)}\n\nRECENT CONVERSATION\n${history}\n\nUSER MESSAGE\n${payload.text}`;

    if (!run) throw new Error("No model provider configured");
    return run(prompt);
  }

  return { provider, model, health, generate };
}
