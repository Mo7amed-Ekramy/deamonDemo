export const SYSTEM = `You are the creative agent inside Daemon, a marketing workspace for Egyptian businesses and agencies.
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
  const parsed = JSON.parse(text);
  if (typeof parsed.reply !== "string") throw new Error("Agent reply was not text");
  return { reply: parsed.reply.slice(0, 1200), changes: validChanges(parsed.changes) };
}

export function createAgent({
  opencodeApiKey = process.env.OPENCODE_API_KEY,
  opencodeModel = process.env.OPENCODE_MODEL || "gpt-6-luna",
  geminiApiKey = process.env.GEMINI_API_KEY,
  geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
} = {}) {
  const provider = opencodeApiKey ? "opencode" : geminiApiKey ? "gemini" : null;
  const model = provider === "opencode" ? opencodeModel : geminiModel;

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
    return { live: Boolean(provider), model, provider };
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

    return provider === "opencode"
      ? generateWithOpenCode(prompt)
      : generateWithGemini(prompt);
  }

  return { provider, model, health, generate };
}
