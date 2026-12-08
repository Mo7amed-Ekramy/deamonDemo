import { useState } from "react";
import { Check, X } from "lucide-react";
import type { Project } from "../data/workspace";

const STEPS = [
  { id: "goal", label: "Write a goal", view: "chat" as const },
  { id: "approve", label: "Approve the plan", view: "approvals" as const },
  { id: "see-ad", label: "See the ad", view: "preview" as const },
];

export function TryItChecklist({
  project,
  onOpen,
  onDismiss,
}: {
  project: Project;
  onOpen: (view: "chat" | "approvals" | "preview") => void;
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
  const done = STEPS.filter((step) =>
    project.checklist.completed.includes(step.id),
  ).length;
  return (
    <section className="dc-try-it" aria-label="Try it yourself">
      <div className="dc-try-it-head">
        <div>
          <span className="dc-kicker">TRY IT YOURSELF</span>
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
          const complete = project.checklist.completed.includes(step.id);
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
