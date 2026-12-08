import { useState } from "react";
import { ArrowUpRight, Check, Pencil, Undo2 } from "lucide-react";
import type { ApprovalDecision, ApprovalItem, Project } from "../data/workspace";
import { waitingApprovals } from "../data/workspace";
import { StatusBadge } from "./ui";

function ApprovalCard({
  item,
  waiting,
  onDecide,
  onOpenNode,
}: {
  item: ApprovalItem;
  waiting: boolean;
  onDecide: (id: string, decision: ApprovalDecision, text?: string) => void;
  onOpenNode: (node: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.description);
  return (
    <li className="dc-approval-card">
      <div className="dc-approval-card-head">
        <div>
          <h3>{item.title}</h3>
          <p>{editing ? "Editing in place" : `Plan v${item.version}`}</p>
        </div>
        <StatusBadge status={item.status} />
      </div>
      {editing ? (
        <div className="dc-approval-edit">
          <label className="sr-only" htmlFor={`approval-${item.id}`}>
            Edit {item.title}
          </label>
          <textarea
            id={`approval-${item.id}`}
            rows={3}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div>
            <button
              className="dc-primary"
              onClick={() => {
                onDecide(item.id, "edit", draft);
                setEditing(false);
              }}
            >
              Save edit
            </button>
            <button
              className="dc-secondary"
              onClick={() => {
                setDraft(item.description);
                setEditing(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <p className="dc-approval-description">{item.description}</p>
      )}
      <div className="dc-approval-actions">
        <button onClick={() => onOpenNode(item.node)}>
          Open in map <ArrowUpRight size={14} />
        </button>
        {waiting && (
          <>
            <button
              className="dc-primary"
              onClick={() => onDecide(item.id, "approve")}
            >
              <Check size={14} /> Approve
            </button>
            <button
              onClick={() => {
                setDraft(item.description);
                setEditing(true);
              }}
            >
              <Pencil size={14} /> Edit
            </button>
            <button onClick={() => onDecide(item.id, "reject")}>
              <Undo2 size={14} /> Reject
            </button>
          </>
        )}
      </div>
    </li>
  );
}

export function ApprovalsInbox({
  project,
  onDecide,
  onOpenNode,
  onPublish,
  onOpenResults,
}: {
  project: Project;
  onDecide: (id: string, decision: ApprovalDecision, text?: string) => void;
  onOpenNode: (node: string) => void;
  onPublish: () => void;
  onOpenResults: () => void;
}) {
  const waiting = waitingApprovals(project);
  const resolved = project.approvals.filter(
    (item) => item.status !== "in_review",
  );
  const readyToPublish =
    project.approvals.length > 0 &&
    project.approvals.every((item) => item.status === "approved");

  return (
    <section className="dc-screen approvals-screen" aria-label="Approvals inbox">
      <div className="dc-approvals-panel">
        <div className="dc-approvals-heading">
          <span className="dc-kicker">APPROVALS INBOX</span>
          <h2>Waiting for your approval</h2>
          <p>
            Nothing launches without a decision. Approve, edit or reject each
            item here — every view updates at once.
          </p>
          <span className="dc-approval-count" aria-live="polite">
            {waiting.length} waiting
          </span>
        </div>

        {waiting.length ? (
          <ul className="dc-approval-list">
            {waiting.map((item) => (
              <ApprovalCard
                key={item.id}
                item={item}
                waiting
                onDecide={onDecide}
                onOpenNode={onOpenNode}
              />
            ))}
          </ul>
        ) : (
          <div className="dc-approval-empty">
            <Check size={24} aria-hidden="true" />
            <h3>Nothing waiting for approval</h3>
            <p>Every item has been decided or is still in draft.</p>
            <button className="dc-secondary" onClick={() => onOpenNode("overview")}>
              Open the campaign map ↗
            </button>
          </div>
        )}

        {resolved.length > 0 && (
          <div className="dc-approval-resolved">
            <h3>Decided and draft items</h3>
            <ul>
              {resolved.map((item) => (
                <ApprovalCard
                  key={item.id}
                  item={item}
                  waiting={false}
                  onDecide={onDecide}
                  onOpenNode={onOpenNode}
                />
              ))}
            </ul>
          </div>
        )}

        <div className="dc-approvals-footer">
          {project.stage === "published" ? (
            <>
              <StatusBadge status="published" />
              <button className="dc-secondary" onClick={onOpenResults}>
                View results ↗
              </button>
            </>
          ) : readyToPublish ? (
            <button className="dc-primary" onClick={onPublish}>
              Publish campaign
            </button>
          ) : (
            <p>Approve every item to unlock publishing.</p>
          )}
        </div>
      </div>
    </section>
  );
}
