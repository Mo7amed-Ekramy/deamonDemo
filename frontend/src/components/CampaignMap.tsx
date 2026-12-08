import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { CampaignCanvas } from "./CampaignCanvas";
import type { ApprovalDecision, Project } from "../data/workspace";
import {
  creativeValue,
  directionFor,
  money,
  projectStatus,
} from "../data/workspace";
import { StatusBadge } from "./ui";
import type { PreviewFormat } from "./CampaignPreview";

export function CampaignMap({
  project,
  node,
  setNode,
  preview,
  discuss,
  approve,
  decide,
  source,
}: {
  project: Project;
  node: string;
  setNode: (node: string) => void;
  preview: (format: PreviewFormat) => void;
  discuss: (text: string) => void;
  approve: () => void;
  decide: (id: string, decision: ApprovalDecision, text?: string) => void;
  source: (id: string) => void;
}) {
  const p = project.plan,
    last = p.changes.at(-1),
    approved = projectStatus(project) === "approved";
  const selected = node === "reel" && !p.reel ? "overview" : node;
  const item = project.approvals.find((approval) => approval.node === selected);
  const [draft, setDraft] = useState(item?.description ?? "");
  useEffect(() => {
    setDraft(item?.description ?? "");
  }, [item?.id, item?.description]);
  const titles: Record<string, string> = {
    overview: project.campaign,
    strategy:
      project.id === "morrow-coffee"
        ? "Your everyday autumn ritual"
        : "Your next chapter",
    copy: `${p.language} captions`,
    visual: "Feed & story concepts",
    reel: "Product reel · 15 seconds",
    schedule: `Publishing · ${p.days} days`,
    learning: "Results & learning",
  };
  return (
    <>
      <CampaignCanvas
        project={project}
        selected={node ? selected : ""}
        onSelect={setNode}
      />
      {node && (
        <aside
          className="dc-inspector canvas-inspector"
          aria-label="Selected campaign details"
          tabIndex={0}
        >
          <button
            className="canvas-inspector-close"
            onClick={() => setNode("")}
            aria-label="Close campaign details"
          >
            <X />
          </button>

          <span className="dc-kicker">PLAN REVIEW · v{p.version}</span>
          <h2>{titles[selected] || titles.overview}</h2>
          <div className="dc-detail-body">
            {selected === "overview" && (
              <>
                <p>
                  {p.days}-day Instagram campaign for {project.name} in{" "}
                  {project.market}.
                </p>
                <ul>
                  <li>3 {p.language} captions</li>
                  <li>Feed and story visual concepts</li>
                  {p.reel && (
                    <li>15-second product reel + voiceover direction</li>
                  )}
                  <li>Ad spend limit: {money(p.budget)}</li>
                </ul>
              </>
            )}
            {selected === "strategy" && (
              <>
                <p>{project.brief}</p>
                <ul>
                  <li>Audience: your local target market</li>
                  <li>Tone: warm and relevant to your brand</li>
                  <li>Goal: bring people closer to your business</li>
                </ul>
              </>
            )}
            {selected === "copy" && (
              <div
                dir={directionFor(p.language)}
                lang={p.language === "English" ? "en" : "ar"}
              >
                {(["headline", "body"] as const).map((artifact) => (
                  <p key={artifact}>
                    {creativeValue(project, artifact).replace(/\n/g, " ")}
                  </p>
                ))}
              </div>
            )}
            {selected === "visual" && (
              <>
                <p>
                  Explore the visual direction in a feed post or story format.
                </p>
                <p>Selected style: {creativeValue(project, "image")}</p>
                <button
                  className="dc-secondary"
                  onClick={() => preview("feed")}
                >
                  Open visual preview ↗
                </button>
              </>
            )}
            {selected === "reel" && (
              <>
                <p>
                  A three-shot storyboard with {p.language} voiceover direction.
                </p>
                <ol>
                  <li>0–5s · Start with the daily rush.</li>
                  <li>5–10s · Reveal the product.</li>
                  <li>10–15s · Invite viewers to discover more.</li>
                </ol>
                <button
                  className="dc-secondary"
                  onClick={() => preview("reel")}
                >
                  Preview storyboard ↗
                </button>
              </>
            )}
            {selected === "schedule" && (
              <>
                <ul>
                  <li>Day 1 · Launch the campaign</li>
                  <li>Day 5 · Introduce the seasonal favourite</li>
                  {p.reel && <li>Day 7 · Product reel</li>}
                  <li>Day {Math.max(6, p.days - 3)} · Final invitation</li>
                </ul>
                <p>Final dates are set when the plan is approved.</p>
              </>
            )}
            {last && (selected === last.node || selected === "overview") && (
              <div className="dc-source-stamp">
                {last.text}
                <br />
                <button
                  className="dc-source-link"
                  onClick={() => source(last.chatId)}
                >
                  From {last.chatTitle} ↗
                </button>
              </div>
            )}
          </div>
          {selected === "learning" && (
            <div className="canvas-learning-note">
              <p>
                Campaign performance and reusable insights will appear here
                after execution.
              </p>
              <p>These results feed the next campaign in this project.</p>
            </div>
          )}
          <div className="dc-plan-facts">
            <div>
              <span>Ad spend limit</span>
              <strong>{money(p.budget)}</strong>
            </div>
            <div>
              <span>Duration</span>
              <strong>{p.days} days</strong>
            </div>
            <div>
              <span>Output language</span>
              <strong>{p.language}</strong>
            </div>
          </div>
          <div className="dc-approval" aria-live="polite">
            <div className="dc-approval-status">
              <span>Decision status</span>
              <StatusBadge status={projectStatus(project)} />
            </div>
            {item && (
              <div className="dc-card-decision">
                <label className="sr-only" htmlFor={`card-approval-${item.id}`}>
                  Edit {item.title}
                </label>
                <textarea
                  id={`card-approval-${item.id}`}
                  rows={2}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                />
                <div>
                  <button
                    className="dc-primary"
                    onClick={() => decide(item.id, "approve")}
                  >
                    Approve this item
                  </button>
                  <button onClick={() => decide(item.id, "edit", draft)}>
                    Save edit
                  </button>
                  <button onClick={() => decide(item.id, "reject")}>
                    Reject
                  </button>
                </div>
                <StatusBadge status={item.status} />
              </div>
            )}
            {approved ? (
              <p>Every item is approved. Open the approvals inbox to publish.</p>
            ) : (
              <>
                <p>
                  Review version {p.version} with its outputs, schedule and
                  spend limit.
                </p>
                <button className="dc-primary" onClick={approve}>
                  Approve all waiting items
                </button>
                <button
                  className="dc-secondary"
                  onClick={() =>
                    discuss(
                      `Please revise the ${selected === "overview" ? "campaign plan" : selected}: `,
                    )
                  }
                >
                  Discuss changes in chat
                </button>
              </>
            )}
          </div>
        </aside>
      )}
    </>
  );
}
