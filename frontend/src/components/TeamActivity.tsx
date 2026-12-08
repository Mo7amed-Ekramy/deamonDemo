import { Check, Loader2 } from "lucide-react";
import type { ActivityStep } from "../data/workspace";

const STATE_LABELS: Record<ActivityStep["state"], string> = {
  pending: "Waiting",
  active: "Working",
  done: "Done",
};

export function TeamActivity({ steps }: { steps: ActivityStep[] }) {
  const working = steps.some((step) => step.state === "active");
  return (
    <section
      className="dc-activity"
      aria-label="Team activity"
      aria-live="polite"
    >
      <div className="dc-activity-head">
        <span className="dc-kicker">TEAM AT WORK</span>
        <span className="dc-activity-live">{working ? "Working…" : "Complete"}</span>
      </div>
      <ol>
        {steps.map((step) => (
          <li key={step.id} className={`is-${step.state}`}>
            <span className="dc-activity-dot" aria-hidden="true">
              {step.state === "done" ? (
                <Check size={11} />
              ) : step.state === "active" ? (
                <Loader2 size={11} className="dc-spin" />
              ) : null}
            </span>
            <strong>{step.role}</strong>
            <span className="dc-activity-label">{step.label}</span>
            <span className="dc-activity-state">{STATE_LABELS[step.state]}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
