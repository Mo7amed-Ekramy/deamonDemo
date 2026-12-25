import { Check } from "lucide-react";
import type { CampaignStage } from "../data/workspace";

/**
 * The real 30-day cycle. The legacy CampaignStage values are mapped onto
 * it so existing callers keep compiling; a caller that already tracks the
 * cycle stage directly can pass `cycleStage` instead.
 */
const CYCLE_STAGES = [
  { id: "intake", label: "Intake" },
  { id: "decision", label: "Decision card" },
  { id: "production", label: "Production" },
  { id: "approval", label: "Approve posts" },
  { id: "launch", label: "Schedule & launch" },
  { id: "evaluate", label: "Evaluate · day 5/13" },
  { id: "report", label: "Report" },
] as const;

type CycleStageId = (typeof CYCLE_STAGES)[number]["id"];

/** Legacy stage -> position in the 30-day cycle. */
const LEGACY_STAGE_INDEX: Record<CampaignStage, number> = {
  brief: 0, // intake questions
  strategy: 1, // assumptions + decision card
  content: 2, // production: copy
  visuals: 2, // production: design
  approval: 3, // owner approves posts
  published: 4, // approved posts scheduled; ads launched separately
  // evaluate (day 5 / day 13) and report come after launch and have no
  // legacy equivalent, so they stay upcoming until cycleStage is passed.
};

const CYCLE_ALIASES: Record<string, CycleStageId> = {
  intake: "intake",
  brief: "intake",
  decision: "decision",
  strategy: "decision",
  production: "production",
  content: "production",
  visuals: "production",
  approval: "approval",
  approvals: "approval",
  launch: "launch",
  published: "launch",
  scheduling: "launch",
  evaluate: "evaluate",
  evaluation: "evaluate",
  report: "report",
};

export function ProgressBar({
  stage,
  cycleStage,
}: {
  stage: CampaignStage;
  /** Optional 30-day cycle stage; overrides the legacy stage mapping. */
  cycleStage?: string;
}) {
  const fromCycle = cycleStage
    ? CYCLE_STAGES.findIndex(
        (item) => item.id === CYCLE_ALIASES[cycleStage.toLowerCase()],
      )
    : -1;
  const current = fromCycle >= 0 ? fromCycle : (LEGACY_STAGE_INDEX[stage] ?? 0);
  return (
    <nav className="dc-progress" aria-label="30-day cycle progress">
      <div className="dc-progress-compact">
        <strong>
          {current + 1} of {CYCLE_STAGES.length}
        </strong>
        <span>
          {CYCLE_STAGES[current]?.label} · 30-day cycle ·{" "}
          <span dir="rtl" lang="ar">
            دورة ٣٠ يوم
          </span>
        </span>
      </div>
      <ol>
        {CYCLE_STAGES.map((item, index) => (
          <li
            key={item.id}
            className={
              index < current
                ? "is-complete"
                : index === current
                  ? "is-current"
                  : "is-upcoming"
            }
            aria-current={index === current ? "step" : undefined}
          >
            <span className="dc-progress-dot" aria-hidden="true">
              {index < current ? <Check size={12} /> : index + 1}
            </span>
            <span className="dc-progress-label">{item.label}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
