import { useState } from "react";
import { Check, Pencil, Undo2 } from "lucide-react";
import type { ApprovalDecision, ApprovalItem, Project } from "../data/workspace";
import { waitingApprovals } from "../data/workspace";
import { StatusBadge } from "./ui";
import { AdLaunchCard, EvaluationsAndReport } from "./FlowPanels";

function ApprovalCard({ item, onDecide }: {
  item: ApprovalItem;
  onDecide: (id: string, decision: ApprovalDecision, text?: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [draft, setDraft] = useState(item.copy || item.description);
  const [reason, setReason] = useState("");
  const waiting = item.status === "in_review";
  return (
    <li className="dc-approval-card" dir="rtl" lang="ar">
      <div className="dc-approval-card-head">
        <div>
          <h3>{item.title}</h3>
          <p>النص والتصميم مع بعض · فاضل {item.roundsLeft ?? 2} من 2 جولة تعديل</p>
        </div>
        <StatusBadge status={item.status} />
      </div>
      <p className="dc-approval-description">{item.copy || item.description}</p>
      <p style={{ opacity: 0.85 }}>🎨 {item.design || "تصميم البوست"}</p>
      {item.rejectReason && <p>آخر سبب رفض: {item.rejectReason}</p>}
      {item.status === "draft" && <p>لسه ما اتنتجش — ما ينفعش يتوافق عليه أو يتنشر دلوقتي.</p>}
      {editing && (
        <div className="dc-approval-edit">
          <label className="sr-only" htmlFor={`approval-${item.id}`}>تعديل {item.title}</label>
          <textarea id={`approval-${item.id}`} rows={3} value={draft}
            onChange={(e) => setDraft(e.target.value)} />
          <div>
            <button className="dc-primary" onClick={() => { onDecide(item.id, "edit", draft); setEditing(false); }}>
              حفظ التعديل
            </button>
            <button className="dc-secondary" onClick={() => setEditing(false)}>إلغاء</button>
          </div>
          <p>التعديل بعد الموافقة بيرجع البوست للمراجعة.</p>
        </div>
      )}
      {rejecting && (
        <div className="dc-approval-edit">
          <label htmlFor={`reject-${item.id}`}>سبب الرفض (جولة تعديل واحدة بتتحسب)</label>
          <textarea id={`reject-${item.id}`} rows={2} value={reason}
            onChange={(e) => setReason(e.target.value)} placeholder="إيه اللي مش عاجبك؟" />
          <div>
            <button className="dc-primary" disabled={!reason.trim()}
              onClick={() => { onDecide(item.id, "reject", reason); setRejecting(false); setReason(""); }}>
              ابعت السبب وعدّل
            </button>
            <button className="dc-secondary" onClick={() => setRejecting(false)}>إلغاء</button>
          </div>
        </div>
      )}
      <div className="dc-approval-actions">
        {waiting && (
          <>
            <button className="dc-primary" onClick={() => onDecide(item.id, "approve")}>
              <Check size={14} /> موافقة
            </button>
            <button onClick={() => { setDraft(item.copy || item.description); setEditing(true); }}>
              <Pencil size={14} /> عدّل النص بنفسك
            </button>
            <button onClick={() => setRejecting(true)}>
              <Undo2 size={14} /> ارفض بسبب
            </button>
          </>
        )}
        {item.status === "approved" && (
          <button onClick={() => { setDraft(item.copy || item.description); setEditing(true); }}>
            <Pencil size={14} /> عدّل (هيرجع للمراجعة)
          </button>
        )}
      </div>
    </li>
  );
}

export function ApprovalsInbox({ project, onDecide, onPublish, onOpenResults, onApproveAll, onApproveAdLaunch }: {
  project: Project;
  onDecide: (id: string, decision: ApprovalDecision, text?: string) => void;
  onOpenNode?: (node: string) => void;
  onPublish: () => void;
  onOpenResults: () => void;
  onApproveAll?: () => void;
  onApproveAdLaunch?: () => void;
}) {
  const waiting = waitingApprovals(project);
  const ready = project.approvals.length > 0 &&
    project.approvals.every((i) => i.status === "approved");
  return (
    <section className="dc-screen approvals-screen" aria-label="صندوق الموافقات" dir="rtl" lang="ar">
      <div className="dc-approvals-panel">
        <div className="dc-approvals-heading">
          <span className="dc-kicker">الموافقات · محاكاة تجريبية</span>
          <h2>{waiting.length ? "مستني موافقتك" : "مفيش حاجة مستنية موافقة"}</h2>
          <p>وافق بوست بوست أو على الكل مرة واحدة. وافق على الكل للبوستات بس، وما بيشغّلش إعلانات أبدًا. مفيش نشر أو صرف قبل الموافقة المطلوبة.</p>
          <span className="dc-approval-count" aria-live="polite">{waiting.length} مستني</span>
          {waiting.length > 0 && onApproveAll && (
            <button className="dc-secondary" onClick={onApproveAll}>
              وافق على كل البوستات المستنية (مش الإعلانات)
            </button>
          )}
        </div>
        <ul className="dc-approval-list">
          {project.approvals.map((item) => (
            <ApprovalCard key={item.id} item={item} onDecide={onDecide} />
          ))}
        </ul>
        <div className="dc-approvals-footer">
          {project.flow.scheduled ? (
            <>
              <StatusBadge status="published" />
              <button className="dc-secondary" onClick={onOpenResults}>شوف التقدم والتقرير ↗</button>
            </>
          ) : ready ? (
            <button className="dc-primary" onClick={onPublish}>
              جدولة البوستات المعتمدة (محاكاة)
            </button>
          ) : (
            <p>وافق على كل البوستات المنتجة عشان الجدولة تتفتح. البوستات اللي لسه ما اتنتجتش ما بتتوافقش.</p>
          )}
        </div>
        {onApproveAdLaunch && <AdLaunchCard project={project} onApprove={onApproveAdLaunch} />}
        <EvaluationsAndReport project={project} />
      </div>
    </section>
  );
}
