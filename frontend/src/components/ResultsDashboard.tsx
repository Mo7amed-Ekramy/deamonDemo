import { StatusBadge } from "./ui";
import type { Project } from "../data/workspace";

const SAMPLE_METRICS = [
  { label: "Reach", value: "42,000", detail: "accounts" },
  { label: "Engagements", value: "3,780", detail: "likes, comments and shares" },
  { label: "Engagement rate", value: "9.0%", detail: "of reached accounts" },
  { label: "Budget used", value: "EGP 3,000", detail: "of the approved limit" },
];

export function ResultsDashboard({ project }: { project: Project }) {
  if (project.stage !== "published")
    return (
      <section className="dc-screen results-screen" aria-label="Campaign results">
        <div className="dc-results-panel">
          <span className="dc-kicker">AFTER PUBLISHING</span>
          <h2>Results unlock after publishing</h2>
          <p>
            Approve every item and publish the campaign to see the sample
            results view.
          </p>
        </div>
      </section>
    );

  return (
    <section className="dc-screen results-screen" aria-label="Campaign results">
      <div className="dc-results-panel">
        <div className="dc-results-heading">
          <div>
            <span className="dc-kicker">AFTER PUBLISHING</span>
            <h2>{project.campaign} · results</h2>
            <p>
              The campaign is published. Every figure below is labelled sample
              data — no ad account is connected and no real results were read.
            </p>
          </div>
          <StatusBadge status="published" />
        </div>
        <div className="dc-metrics">
          {SAMPLE_METRICS.map((metric) => (
            <article key={metric.label}>
              <span className="dc-metric-label">{metric.label}</span>
              <strong>{metric.value}</strong>
              <span className="dc-metric-detail">{metric.detail}</span>
              <span className="dc-sample-tag">Sample data</span>
            </article>
          ))}
        </div>
        <p className="dc-results-note">
          Connect a results source in a real deployment to replace these sample
          figures with live campaign performance.
        </p>
      </div>
    </section>
  );
}
