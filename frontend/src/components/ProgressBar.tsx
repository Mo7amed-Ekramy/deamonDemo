import { Check } from "lucide-react";
import { CAMPAIGN_STAGES } from "../data/workspace";
import type { CampaignStage } from "../data/workspace";

export function ProgressBar({ stage }: { stage: CampaignStage }) {
  const current = CAMPAIGN_STAGES.findIndex((item) => item.id === stage);
  return (
    <nav className="dc-progress" aria-label="Campaign progress">
      <div className="dc-progress-compact">
        <strong>
          {current + 1} of {CAMPAIGN_STAGES.length}
        </strong>
        <span>{CAMPAIGN_STAGES[current]?.label}</span>
      </div>
      <ol>
        {CAMPAIGN_STAGES.map((item, index) => (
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
