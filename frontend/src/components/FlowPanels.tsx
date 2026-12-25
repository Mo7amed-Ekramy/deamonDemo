import { useState } from "react";
import type { Project } from "../data/workspace";
import { BADGE_LABELS, money, splitCeiling } from "../data/workspace";

const box: React.CSSProperties = {
  border: "1px solid var(--dc-border, #333)", borderRadius: 16, padding: 16,
  margin: "12px 0", background: "var(--dc-surface, rgba(127,127,127,.08))",
};
const row: React.CSSProperties = { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 };
const chip: React.CSSProperties = {
  border: "1px solid currentColor", borderRadius: 999, padding: "2px 10px", fontSize: 12,
};

export const INTAKE_QUESTIONS = [
  { q: "بتبيع إيه بالظبط؟", why: "عشان نكتب عن منتجك الحقيقي، مش كلام عام.", skip: "لو تخطيت: هنكتب من غير ادعاءات محددة عن المنتج." },
  { q: "بتبيع لمين وفين؟", why: "عشان الاستهداف والمكان يبقوا صح من الأول.", skip: "لو تخطيت: هنفترض جمهور عام في مصر ونعلم الافتراض." },
  { q: "هدف الحملة إيه؟ رسائل، زيارات، ولا تعريف بالبراند؟", why: "عشان نقيس على الهدف ده ونظبط الخطة عليه.", skip: "لو تخطيت: هنفترض رسائل واستفسارات." },
  { q: "سقفك الشهري كام؟ الرقم شامل الإعلانات والإدارة والإنتاج والضريبة، ومش هنعديه.", why: "عشان الخطة تتبني على رقمك الحقيقي من الأول.", skip: "السقف أساسي: من غيره مش هنقدر نجهز بطاقة قرار." },
];

export function IntakePanel({ project, onAnswer }: {
  project: Project;
  onAnswer: (answer: string, skipped?: boolean) => void;
}) {
  const [value, setValue] = useState("");
  const step = project.flow.intake.step;
  if (step >= 4) return null;
  const item = INTAKE_QUESTIONS[step];
  return (
    <section dir="rtl" lang="ar" style={box} aria-label="أسئلة البداية">
      <span className="dc-kicker">سؤال {step + 1} من 4 · محاكاة تجريبية</span>
      <h3>{item.q}</h3>
      <p>ليه بنسأل؟ {item.why}</p>
      <p style={{ opacity: 0.8 }}>{item.skip}</p>
      {step === 3 ? (
        <>
          <div style={row}>
            {[3000, 5000, 10000].map((n) => (
              <button key={n} className="dc-secondary" onClick={() => onAnswer(String(n))}>
                {money(n)} / شهر
              </button>
            ))}
            <button className="dc-secondary" onClick={() => onAnswer("5000")}>
              اقترح لي — {money(5000)} (مثال للبداية، عدّله براحتك)
            </button>
          </div>
          <div style={row}>
            <input aria-label="سقف شهري حر" inputMode="numeric" value={value}
              onChange={(e) => setValue(e.target.value)} placeholder="أو اكتب رقمك بنفسك" />
            <button className="dc-primary" disabled={!value.trim()}
              onClick={() => { onAnswer(value); setValue(""); }}>تأكيد السقف</button>
          </div>
        </>
      ) : (
        <div style={row}>
          <input aria-label={item.q} value={value} onChange={(e) => setValue(e.target.value)}
            placeholder="اكتب إجابتك" style={{ flex: 1, minWidth: 220 }} />
          <button className="dc-primary" disabled={!value.trim()}
            onClick={() => { onAnswer(value); setValue(""); }}>التالي</button>
          <button className="dc-secondary" onClick={() => onAnswer("", true)}>مش عارف / تخطي</button>
        </div>
      )}
    </section>
  );
}

export function AssumptionsPanel({ project, onEdit }: {
  project: Project;
  onEdit: (id: string, value: string) => void;
}) {
  if (!project.flow.assumptions.length) return null;
  return (
    <section dir="rtl" lang="ar" style={box} aria-label="الافتراضات وشارات المصدر">
      <span className="dc-kicker">الافتراضات · قابلة للتعديل</span>
      <h3>دي الحاجات اللي هنشتغل على أساسها</h3>
      <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 10 }}>
        {project.flow.assumptions.map((a) => (
          <li key={a.id}>
            <strong>{a.label}: </strong>
            <span style={chip}>{BADGE_LABELS[a.badge]}</span>
            <div>
              <input aria-label={`تعديل ${a.label}`} defaultValue={a.value} style={{ width: "100%" }}
                onBlur={(e) => { if (e.target.value !== a.value) onEdit(a.id, e.target.value); }} />
            </div>
            <small style={{ opacity: 0.8 }}>{a.detail}</small>
          </li>
        ))}
      </ul>
      <p>{project.flow.sourcesUnlocked
        ? "المصادر الكاملة مفتوحة بعد تأكيد بطاقة القرار (محاكاة). في الديمو مفيش مصادر حقيقية مربوطة."
        : "الشارات ظاهرة دلوقتي، والمصادر الكاملة بتتفتح بعد تأكيد بطاقة القرار والدفع."}</p>
    </section>
  );
}

export function DecisionCard({ project, onConfirm }: {
  project: Project; onConfirm: () => void;
}) {
  const ceiling = project.flow.intake.ceiling || project.plan.budget || 5000;
  const split = splitCeiling(ceiling);
  const intake = project.flow.intake;
  if (intake.step < 4) return null;
  const fields: [string, string][] = [
    ["1. الهدف", intake.goal || "رسائل واستفسارات (افتراض معلم)"],
    ["2. الجمهور العام", intake.audience || "جمهور عام في مصر (افتراض معلم)"],
    ["3. زاوية الحملة", `نعرّف الناس بـ${project.name} و${intake.sell || "منتجاته"} بكلام عامي واضح، من غير وعود مبيعات`],
    ["4. المخرجات", "3 بوستات فيسبوك وإنستجرام (نص + تصميم لكل بوست)، جولتين تعديل لكل بوست. الريل والفيديو بره الباقة وبسعر وموافقة قبل الإنتاج."],
    ["5. تقسيم السقف", `إعلانات ${money(split.ads)} + إدارة ${money(split.management)} + إنتاج ${money(split.production)} = ${money(ceiling)} شامل الضريبة. أرقام مثال للعرض، مش سعر نهائي.`],
    ["6. الافتراضات المؤثرة", "ظاهرة فوق بشارات مصدرها وقابلة للتعديل قبل التأكيد."],
    ["7. حدود القياس", "هنقيس أرقام المنصة + فيدباك اختياري سريع منك عن الرسائل والمبيعات، وهنفرق بينهم. مفيش وصول لموقعك أو رسائلك أو مبيعاتك، ومفيش ضمان مبيعات."],
    ["8. الإلغاء والاسترداد", "إلغاء في أي وقت، والاسترداد للي ما اتنفذش بس حسب مراحل معلنة. فلوس الإعلانات بتتدفع لـMeta مباشرة من حسابك، وDaemon ما بيمسكهاش."],
  ];
  return (
    <section dir="rtl" lang="ar" style={box} aria-label="بطاقة القرار قبل الدفع">
      <span className="dc-kicker">بطاقة القرار · قبل أي دفع · دورة 30 يوم وتقييم يوم 5 و13 بعد إطلاق الإعلان</span>
      <h3>راجع قبل ما تأكد</h3>
      <dl style={{ display: "grid", gap: 8 }}>
        {fields.map(([k, v]) => (
          <div key={k}><dt><strong>{k}</strong></dt><dd style={{ margin: 0 }}>{v}</dd></div>
        ))}
      </dl>
      {project.flow.decisionConfirmed
        ? <p>✅ اتأكدت البطاقة (محاكاة دفع — مفيش فلوس اتحركت).</p>
        : <button className="dc-primary" onClick={onConfirm}>تأكيد بطاقة القرار (محاكاة دفع)</button>}
    </section>
  );
}

export function PendingChangeCard({ project, onConfirm, onCancel }: {
  project: Project; onConfirm: () => void; onCancel: () => void;
}) {
  const pending = project.flow.pendingChange;
  if (!pending) return null;
  return (
    <section dir="rtl" lang="ar" style={box} aria-label="اقتراح تغيير">
      <h3>اقتراح تغيير — مش هيتطبق غير بتأكيدك</h3>
      <p>{pending.label}: من <strong>{pending.before}</strong> لـ <strong>{pending.after}</strong></p>
      <p>لو أكدت، الموافقات المتأثرة هترجع للمراجعة.</p>
      <div style={row}>
        <button className="dc-primary" onClick={onConfirm}>تأكيد التغيير</button>
        <button className="dc-secondary" onClick={onCancel}>لا، سيبه زي ما هو</button>
      </div>
    </section>
  );
}

export function AdLaunchCard({ project, onApprove }: {
  project: Project; onApprove: () => void;
}) {
  const launch = project.flow.adLaunch;
  if (!project.flow.decisionConfirmed) return null;
  const rows: [string, string][] = [
    ["الحساب", launch.account], ["الإعلان", launch.creative],
    ["الاستهداف", launch.targeting], ["المدة", `${launch.startDate} — ${launch.endDate}`],
    ["حد يومي", money(launch.dailyCap)], ["حد إجمالي", money(launch.totalCap)],
    ["وجهة التواصل", launch.destination],
  ];
  return (
    <section dir="rtl" lang="ar" style={box} aria-label="بطاقة إطلاق الإعلانات">
      <span className="dc-kicker">إطلاق الإعلانات · موافقة لوحدها بره وافق على الكل</span>
      <h3>{launch.status === "launched" ? "الإعلان اتوافق على إطلاقه (محاكاة)" : "راجع سجل التنفيذ قبل الإطلاق"}</h3>
      <dl style={{ display: "grid", gap: 6 }}>
        {rows.map(([k, v]) => <div key={k}><dt><strong>{k}</strong></dt><dd style={{ margin: 0 }}>{v}</dd></div>)}
      </dl>
      <p>الإعلان واقف لحد موافقة الإطلاق دي. وافق على الكل ما بيشغّلش إعلانات أبدًا.</p>
      {launch.status === "in_review" && (
        <button className="dc-primary" onClick={onApprove}>موافقة على إطلاق الإعلان (محاكاة)</button>
      )}
    </section>
  );
}

export function EvaluationsAndReport({ project }: { project: Project }) {
  if (!project.flow.scheduled && project.flow.adLaunch.status !== "launched") return null;
  const ceiling = project.plan.budget || 5000;
  const split = splitCeiling(ceiling);
  const spent = Math.round(split.ads * 0.6);
  return (
    <section dir="rtl" lang="ar" style={box} aria-label="التقييمات والتقرير">
      <span className="dc-kicker">بيانات عينة · محاكاة</span>
      <h3>تقييم يوم 5 بعد إطلاق الإعلان</h3>
      <p>أرقام المنصة (عينة): وصول 12,400 · تفاعل 980. اقتراحنا: نكمل زي ما احنا لحد يوم 13. أي تغيير صرف محتاج موافقتك.</p>
      <h3>تقييم يوم 13</h3>
      <p>أرقام المنصة (عينة): وصول 31,000 · رسائل من المنصة 46. فيدباكك الاختياري (عينة، منفصل عن أرقام المنصة): قلت إن جالك استفسارات أكتر. اقتراحنا: نعدل بوست واحد ونكمل.</p>
      <h3>تقرير آخر الدورة (يوم 30) — عينة</h3>
      <ul>
        <li>اتصرف من ميزانية الإعلانات: {money(spent)} من {money(split.ads)}، والباقي {money(split.ads - spent)} في حسابك على Meta.</li>
        <li>اتنشر 3 بوستات واشتغل إعلان واحد بعد موافقة إطلاق منفصلة (محاكاة).</li>
        <li>أرقام المنصة لوحدها، وفيدباكك عن الرسائل والمبيعات لوحده — ما بنخلطهمش.</li>
        <li>اتعلمنا وحفظنا في ملف البراند: الجمهور والمكان والهدف والسقف اللي أكدتهم.</li>
        <li>خطة الدورة الجاية المقترحة: نفس السقف {money(ceiling)} أو عدّله قبل أي دفع.</li>
      </ul>
    </section>
  );
}
