import { Check, Loader2 } from "lucide-react";
import type { ActivityStep } from "../data/workspace";

/**
 * One client-facing line only. Internal specialist roles are
 * never shown to the business owner —
 * the owner talks to a single agent voice.
 */
export function TeamActivity({ steps }: { steps: ActivityStep[] }) {
  if (!steps.length) return null;
  const done = steps.every((step) => step.state === "done");
  return (
    <section
      className="dc-activity"
      aria-label="Plan preparation status"
      aria-live="polite"
    >
      <div className="dc-activity-head">
        <span className="dc-activity-dot" aria-hidden="true">
          {done ? (
            <Check size={11} />
          ) : (
            <Loader2 size={11} className="dc-spin" />
          )}
        </span>
        <span>
          {done ? (
            <>
              Your plan is ready for your review ·{" "}
              <span dir="rtl" lang="ar">
                خطتك جاهزة للمراجعة
              </span>
            </>
          ) : (
            <>
              Preparing your plan ·{" "}
              <span dir="rtl" lang="ar">
                بنجهز خطتك
              </span>
            </>
          )}
        </span>
      </div>
    </section>
  );
}
