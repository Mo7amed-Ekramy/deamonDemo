import type { Project, LiveChange, LiveResult } from "./workspace";

interface AgentRequest {
  project: {
    name: string;
    campaign: string;
    brief: string;
    stage: string;
    language: string;
    budget: number;
    days: number;
    reel: boolean;
    approvals: { title: string; status: string; description: string }[];
  };
  text: string;
  history: { role: string; text: string }[];
}

function sanitize(data: unknown): LiveResult {
  const value = data as Partial<LiveResult> | null;
  const reply =
    typeof value?.reply === "string" && value.reply.trim()
      ? value.reply.trim().slice(0, 1200)
      : "I’ve saved that note to this conversation. Tell me what you’d like to change and I’ll update the shared plan.";
  const changes: LiveChange[] = [];
  for (const change of Array.isArray(value?.changes) ? value.changes : []) {
    if (!change || typeof change !== "object") continue;
    switch (change.kind) {
      case "budget":
      case "days": {
        const numeric = change as unknown as Record<string, unknown>;
        if (Number.isFinite(Number(numeric.amount ?? numeric.days)))
          changes.push(change as LiveChange);
        break;
      }
      case "language":
        if (
          ["Egyptian Arabic", "Arabic", "English"].includes(
            String(change.language),
          )
        )
          changes.push(change as LiveChange);
        break;
      case "reel":
        if (typeof change.enabled === "boolean") changes.push(change);
        break;
      case "copy":
        if (
          Array.isArray(change.lines) &&
          change.lines.every((line: unknown) => typeof line === "string")
        )
          changes.push(change as LiveChange);
        break;
      case "visual":
        if (typeof change.description === "string") changes.push(change);
        break;
    }
  }
  return { reply, changes };
}

export async function askAgent(
  project: Project,
  text: string,
  history: { role: string; text: string }[],
): Promise<LiveResult> {
  const payload: AgentRequest = {
    project: {
      name: project.name,
      campaign: project.campaign,
      brief: project.brief,
      stage: project.stage,
      language: project.plan.language,
      budget: project.plan.budget,
      days: project.plan.days,
      reel: project.plan.reel,
      approvals: project.approvals.map((item) => ({
        title: item.title,
        status: item.status,
        description: item.description,
      })),
    },
    text,
    history,
  };
  const response = await fetch("/api/agent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    let message = `Agent request failed (${response.status})`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      /* Keep the status-based message. */
    }
    throw new Error(message);
  }
  return sanitize(await response.json());
}
