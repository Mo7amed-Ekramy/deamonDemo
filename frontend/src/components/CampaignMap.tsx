import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { CampaignCanvas } from "./CampaignCanvas";
import type { ApprovalDecision, ApprovalItem, Project } from "../data/workspace";
import {
  creativeValue,
  directionFor,
  money,
  projectStatus,
} from "../data/workspace";
import { StatusBadge } from "./ui";
import type { PreviewFormat } from "./CampaignPreview";

/** The budget is an all-inclusive monthly ceiling, never an ad-spend limit. */
const BUDGET_LABEL_EN =
  "Monthly ceiling — including ads, management, production and tax";
const BUDGET_LABEL_AR =
  "السقف الشهري شامل الإعلانات والإدارة والإنتاج والضريبة";

/**
 * Optional per-post fields the data model may grow. Read defensively so
 * this compiles and behaves against the current model too.
 */
type ApprovalExtras = {
  copy?: unknown;
  design?: unknown;
  roundsLeft?: unknown;
  rejectReason?: unknown;
  scheduledAt?: unknown;
};

function extrasOf(item: ApprovalItem | undefined): ApprovalExtras {
  return (item ?? {}) as ApprovalExtras;
}

function textOf(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function scheduledLabel(value: unknown): string | undefined {
  const text = textOf(value);
  if (!text) return undefined;
  const date = new Date(text);
  return Number.isNaN(date.getTime())
    ? text
    : date.toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      });
}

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
    last = p.changes.at(-1);
  const selected = node === "reel" && !p.reel ? "overview" : node;
  const item = project.approvals.find((approval) => approval.node === selected);
  const extras = extrasOf(item);
  const itemCopy = textOf(extras.copy);
  const itemDesign = textOf(extras.design);
  const roundsLeft =
    typeof extras.roundsLeft === "number" ? extras.roundsLeft : undefined;
  const rejectReason = textOf(extras.rejectReason);
  const scheduledAt = scheduledLabel(extras.scheduledAt);

  // Approve-all covers posts waiting for review only. Drafts are not
  // approvable yet, and approving posts never launches ads.
  const waiting = project.approvals.filter(
    (approval) => approval.status === "in_review",
  );
  const drafts = project.approvals.filter(
    (approval) => approval.status === "draft",
  );
  const allApproved =
    project.approvals.length > 0 &&
    project.approvals.every(
      (approval) =>
        approval.status === "approved" || approval.status === "published",
    );

  const [draft, setDraft] = useState(itemCopy ?? item?.description ?? "");
  useEffect(() => {
    setDraft(itemCopy ?? item?.description ?? "");
  }, [item?.id, item?.description, itemCopy]);

  const flow = ((project as { flow?: unknown }).flow ?? {}) as Record<
    string,
    unknown
  >;
  const intake = (flow.intake ?? {}) as Record<string, unknown>;
  const audience = textOf(intake.audience) ?? textOf(flow.audience);
  const goal = textOf(intake.goal) ?? textOf(flow.goal);
  const ceilingLabel =
    p.budget > 0 ? money(p.budget) : "Not set yet — you choose it in intake";

  const titles: Record<string, string> = {
    overview: project.campaign,
    strategy: "Plan & direction",
    copy: `${p.language} post copy`,
    visual: "Post design · Facebook + Instagram",
    reel: "Reel — extra work",
    schedule: `Schedule approved posts · ${p.days}-day cycle`,
    learning: "Progress, evaluation & report",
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
                  {p.days}-day cycle for {project.name} in {project.market} —
                  Facebook + Instagram.
                </p>
                <ul>
                  <li>Posts with copy and design together, for your approval</li>
                  <li>Approved posts get scheduled; nothing goes out early</li>
                  <li>
                    Ads launch only from their own ad-launch card, with your
                    separate approval
                  </li>
                  {p.reel && (
                    <li>
                      Reel included as extra work — priced and approved first
                    </li>
                  )}
                  <li>
                    {BUDGET_LABEL_EN}: {ceilingLabel}
                    <br />
                    <span dir="rtl" lang="ar">
                      {BUDGET_LABEL_AR}
                    </span>
                  </li>
                </ul>
              </>
            )}
            {selected === "strategy" && (
              <>
                <p>{project.brief}</p>
                <ul>
                  <li>Audience: {audience ?? "your local target market"}</li>
                  <li>Tone: warm and relevant to your brand</li>
                  <li>Goal: {goal ?? "bring people closer to your business"}</li>
                  <li>
                    Assumptions and the budget split sit on the decision card
                    for your approval before production starts.
                  </li>
                </ul>
              </>
            )}
            {selected === "copy" && (
              <div
                dir={directionFor(p.language)}
                lang={p.language === "English" ? "en" : "ar"}
              >
                {/* The exact text that would be scheduled — no paraphrase. */}
                {(["headline", "body"] as const).map((artifact) => (
                  <p key={artifact} style={{ whiteSpace: "pre-wrap" }}>
                    {creativeValue(project, artifact)}
                  </p>
                ))}
              </div>
            )}
            {selected === "visual" && (
              <>
                <p>
                  The design that goes with the copy, for Facebook and
                  Instagram. You approve copy and design together, as one
                  post.
                </p>
                {itemDesign && <p>Design direction: {itemDesign}</p>}
                <button
                  className="dc-secondary"
                  onClick={() => preview("feed")}
                >
                  Open post preview ↗
                </button>
              </>
            )}
            {selected === "reel" && (
              <>
                <p>
                  <strong>Extra work:</strong> a reel is priced and approved
                  first, separately, before any work starts.{" "}
                  <span dir="rtl" lang="ar">
                    الريل شغل إضافي، بيتم تسعيره واعتماده الأول.
                  </span>
                </p>
                <p>
                  A three-shot storyboard with {p.language} voiceover direction.
                </p>
                <ol>
                  <li>0–5s · Start with the customer's problem.</li>
                  <li>5–10s · Show your product or service.</li>
                  <li>10–15s · Invite viewers to get in touch.</li>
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
                  <li>
                    Posts are scheduled only after you approve them — copy and
                    design together.
                  </li>
                  <li>
                    Ads are not scheduled here: they launch only from the
                    separate ad-launch card, with its own approval.
                  </li>
                  <li>Day 5 · First evaluation: continue, edit, stop or scale</li>
                  <li>Day 13 · Second evaluation, same choices</li>
                  <li>
                    End of the {p.days}-day cycle · Your report, in your
                    language
                  </li>
                </ul>
                {scheduledAt ? (
                  <p>Scheduled for {scheduledAt}.</p>
                ) : (
                  <p>Final dates are set once the posts are approved.</p>
                )}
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
                Progress, spend against your monthly ceiling, and the day-5
                and day-13 evaluations appear here once the cycle is running.
              </p>
              <p>
                The end-of-cycle report closes the month and feeds the next
                cycle for {project.name}.
              </p>
            </div>
          )}
          <div className="dc-plan-facts">
            <div>
              <span>
                Monthly ceiling (incl. ads, management, production &amp; tax)
                <br />
                <span dir="rtl" lang="ar">
                  {BUDGET_LABEL_AR}
                </span>
              </span>
              <strong>{ceilingLabel}</strong>
            </div>
            <div>
              <span>Cycle</span>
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
                {(itemCopy || itemDesign) && (
                  <div className="dc-note">
                    <strong>Exact post, as it would be scheduled</strong>
                    {itemCopy && (
                      <p
                        dir={directionFor(p.language)}
                        lang={p.language === "English" ? "en" : "ar"}
                        style={{ whiteSpace: "pre-wrap" }}
                      >
                        {itemCopy}
                      </p>
                    )}
                    {itemDesign && <p>Design: {itemDesign}</p>}
                  </div>
                )}
                {roundsLeft !== undefined && (
                  <p className="dc-muted">
                    {roundsLeft} of 2 revision rounds left
                  </p>
                )}
                {rejectReason && (
                  <p className="dc-muted">
                    Sent back because: {rejectReason}
                  </p>
                )}
                {scheduledAt && (
                  <p className="dc-muted">Scheduled for {scheduledAt}</p>
                )}
                {item.status === "draft" && (
                  <p className="dc-muted">
                    Not ready for approval yet — this is still being prepared.{" "}
                    <span dir="rtl" lang="ar">لسه مش جاهز للموافقة.</span>
                  </p>
                )}
                {(item.status === "approved" ||
                  item.status === "published") && (
                  <p className="dc-muted">
                    Approved. Saving an edit sends it back for review —
                    approval resets.
                  </p>
                )}
                <label className="sr-only" htmlFor={`card-approval-${item.id}`}>
                  Edit {item.title}
                </label>
                <textarea
                  id={`card-approval-${item.id}`}
                  rows={2}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                />
                <p className="dc-muted">
                  Any saved edit resets this item's approval.{" "}
                  <span dir="rtl" lang="ar">
                    أي تعديل بيرجع البند للمراجعة من جديد.
                  </span>
                </p>
                <div>
                  <button
                    className="dc-primary"
                    disabled={item.status !== "in_review"}
                    onClick={() => decide(item.id, "approve")}
                  >
                    {itemCopy || item.node === "copy" || item.node === "visual"
                      ? "Approve this post"
                      : "Approve this item"}
                  </button>
                  <button onClick={() => decide(item.id, "edit", draft)}>
                    Save edit
                  </button>
                  <button
                    disabled={item.status !== "in_review"}
                    onClick={() => decide(item.id, "reject")}
                  >
                    Reject
                  </button>
                </div>
                <StatusBadge status={item.status} />
              </div>
            )}
            {allApproved ? (
              <p>
                Every post is approved. Next, schedule the approved posts from
                the approvals inbox. Ads still need their own approval on the
                ad-launch card — approving posts never launches ads.{" "}
                <span dir="rtl" lang="ar">
                  الموافقة على البوستات مش بتشغّل إعلانات.
                </span>
              </p>
            ) : waiting.length > 0 ? (
              <>
                <p>
                  {waiting.length}{" "}
                  {waiting.length === 1 ? "post is" : "posts are"} waiting for
                  your review
                  {drafts.length > 0 &&
                    `; ${drafts.length} still being prepared and not approvable yet`}
                  .
                </p>
                <button className="dc-primary" onClick={approve}>
                  Approve all posts waiting for review ({waiting.length})
                </button>
                <p className="dc-muted">
                  This approves posts only — it never launches ads. Ads need
                  separate approval on the ad-launch card.{" "}
                  <span dir="rtl" lang="ar">
                    دي موافقة على البوستات بس، ومش بتشغّل إعلانات.
                  </span>
                </p>
              </>
            ) : (
              <p>
                No posts are waiting for review yet
                {drafts.length > 0 &&
                  " — drafts are still being prepared and can't be approved"}
                . You'll be asked to approve each post, copy and design
                together, before anything is scheduled.
              </p>
            )}
            <button
              className="dc-secondary"
              onClick={() =>
                discuss(
                  `Please propose a change to the ${selected === "overview" ? "plan" : selected} for my approval first: `,
                )
              }
            >
              Discuss changes in chat
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
