import { useState } from "react";
import { Check, X } from "lucide-react";
import type { Project } from "../data/workspace";

type ChecklistView = "chat" | "map" | "preview" | "approvals" | "results";

interface ChecklistStep {
  id: string;
  label: string;
  view: ChecklistView;
  /** Checklist ids that count as completing this step (incl. legacy ids). */
  aliases: string[];
  /** Completion derived from project state, for flows that don't tick ids. */
  derived?: (project: Project) => boolean;
}

/** Optional flow fields the data model may grow; read defensively. */
function flowOf(project: Project): Record<string, unknown> {
  const flow = (project as { flow?: unknown }).flow;
  return flow && typeof flow === "object"
    ? (flow as Record<string, unknown>)
    : {};
}

const STEPS: ChecklistStep[] = [
  {
    id: "intake",
    label: "Answer the intake questions",
    view: "chat",
    aliases: ["intake", "goal"],
    derived: (project) => {
      const flow = flowOf(project);
      const intake = (flow.intake ?? {}) as Record<string, unknown>;
      return (
        flow.intakeComplete === true ||
        (typeof intake.step === "number" && intake.step >= 4) ||
        project.stage !== "brief"
      );
    },
  },
  {
    id: "decision",
    label: "Review the decision card & budget ceiling",
    view: "chat",
    aliases: ["decision", "decision-card"],
    derived: (project) =>
      flowOf(project).decisionConfirmed === true ||
      flowOf(project).decisionApproved === true ||
      flowOf(project).decisionCardApproved === true ||
      project.approvals.some(
        (item) => item.status === "in_review" || item.status === "approved",
      ),
  },
  {
    id: "approve-posts",
    label: "Approve your posts (copy + design)",
    view: "approvals",
    aliases: ["approve-posts", "approve"],
    derived: (project) =>
      project.approvals.length > 0 &&
      project.approvals.every(
        (item) => item.status === "approved" || item.status === "published",
      ),
  },
  {
    id: "ad-launch",
    label: "Approve the ad-launch card (separate from posts)",
    view: "approvals",
    aliases: ["ad-launch", "ads", "launch"],
    derived: (project) => {
      const flow = flowOf(project);
      const adLaunch = (flow.adLaunch ?? {}) as Record<string, unknown>;
      return (
        flow.adLaunchApproved === true ||
        flow.adsApproved === true ||
        adLaunch.status === "approved" ||
        adLaunch.status === "launched"
      );
    },
  },
  {
    id: "progress",
    label: "Follow progress & your end-of-cycle report",
    view: "results",
    aliases: ["progress", "report", "results"],
    derived: (project) =>
      flowOf(project).reportReady === true ||
      flowOf(project).scheduled === true ||
      project.stage === "published",
  },
];

function isComplete(project: Project, step: ChecklistStep): boolean {
  return (
    step.aliases.some((id) => project.checklist.completed.includes(id)) ||
    (step.derived?.(project) ?? false)
  );
}

export function TryItChecklist({
  project,
  onOpen,
  onDismiss,
}: {
  project: Project;
  onOpen: (view: ChecklistView) => void;
  onDismiss: () => void;
}) {
  const key = `daemon.checklist.dismissed:${project.id}`;
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  });
  if (dismissed) return null;
  const done = STEPS.filter((step) => isComplete(project, step)).length;
  return (
    <section className="dc-try-it" aria-label="Your 30-day cycle checklist">
      <div className="dc-try-it-head">
        <div>
          <span className="dc-kicker">
            YOUR 30-DAY CYCLE ·{" "}
            <span dir="rtl" lang="ar">
              دورتك الشهرية
            </span>
          </span>
          <strong>
            {done} of {STEPS.length} done
          </strong>
        </div>
        <button
          className="icon-button"
          aria-label="Dismiss the guided checklist"
          onClick={() => {
            try {
              sessionStorage.setItem(key, "1");
            } catch {
              /* Dismissal still lasts for this render. */
            }
            setDismissed(true);
            onDismiss();
          }}
        >
          <X />
        </button>
      </div>
      <ol>
        {STEPS.map((step) => {
          const complete = isComplete(project, step);
          return (
            <li key={step.id} className={complete ? "is-done" : undefined}>
              <button onClick={() => onOpen(step.view)}>
                <span className="dc-try-it-check" aria-hidden="true">
                  {complete ? <Check size={12} /> : ""}
                </span>
                {step.label}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
