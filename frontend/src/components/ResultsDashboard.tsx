import { StatusBadge } from "./ui";
import type { Project } from "../data/workspace";
import { money, splitCeiling, waitingApprovals } from "../data/workspace";
import { EvaluationsAndReport } from "./FlowPanels";

export function ResultsDashboard({ project }: { project: Project }) {
  const ceiling = project.plan.budget || 0;
  const split = splitCeiling(ceiling);
  const launched = project.flow.adLaunch.status === "launched";
  const spent = launched ? Math.round(split.ads * 0.6) : 0;
  const published = project.approvals.filter((i) => i.status === "published").length;
  const upcoming = project.approvals.filter((i) => i.status === "approved").length;
  const metrics = [
    { label: "السقف الشهري الشامل", value: ceiling ? money(ceiling) : "لسه ما اتحددش", detail: "إعلانات + إدارة + إنتاج + ضريبة (مثال، مش سعر)" },
    { label: "ميزانية الإعلانات", value: money(split.ads), detail: `اتصرف منها ${money(spent)} (عينة) والباقي ${money(split.ads - spent)} في حسابك على Meta` },
    { label: "بوستات اتجدولت", value: String(published), detail: "محاكاة — مفيش نشر حقيقي" },
    { label: "بوستات جاية / مستنية موافقة", value: `${upcoming} / ${waitingApprovals(project).length}`, detail: "صفحة التقدم هي السجل، مش كلام الموديل" },
  ];
  return (
    <section className="dc-screen results-screen" aria-label="صفحة التقدم" dir="rtl" lang="ar">
      <div className="dc-results-panel">
        <div className="dc-results-heading">
          <div>
            <span className="dc-kicker">صفحة التقدم · بيانات عينة</span>
            <h2>{project.campaign}</h2>
            <p>الأرقام دي عينة معلمة بوضوح ومتسقة مع خطتك. مفيش حساب إعلانات مربوط ومفيش نتائج حقيقية اتقرت.</p>
          </div>
          <StatusBadge status={project.flow.scheduled ? "published" : "in_review"} />
        </div>
        <div className="dc-metrics">
          {metrics.map((m) => (
            <article key={m.label}>
              <span className="dc-metric-label">{m.label}</span>
              <strong>{m.value}</strong>
              <span className="dc-metric-detail">{m.detail}</span>
              <span className="dc-sample-tag">بيانات عينة</span>
            </article>
          ))}
        </div>
        <h3>أرقام المنصة (عينة، منفصلة)</h3>
        <p>وصول 31,000 يعني الحساب شاف المحتوى مرة على الأقل. تفاعل 2,400 يعني إعجاب أو تعليق أو مشاركة. دي أرقام منصة، مش مبيعات.</p>
        <h3>فيدباكك الاختياري (عينة، منفصل عن أرقام المنصة)</h3>
        <p>انت قلت إن جالك استفسارات أكتر. ده كلامك انت عن الرسائل والمبيعات اللي احنا ما بنشوفهاش، وبنستخدمه مع أرقام المنصة لتعديل الدورة الجاية من غير ما نخلطهم.</p>
        <EvaluationsAndReport project={project} />
      </div>
    </section>
  );
}
