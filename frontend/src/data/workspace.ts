// Daemon demo state — committee build aligned to SRS v1.1.
// Demo defaults (not product decisions): decision-card figures are examples,
// and every change is treated as material for approval reset (TBD-19).
export type AccountType = "business" | "agency";
export type OutputLanguage = "Egyptian Arabic" | "Arabic" | "English";
export function directionFor(language: OutputLanguage) {
  return language === "English" ? "ltr" : "rtl";
}
export type CampaignStage =
  | "brief" | "strategy" | "content" | "visuals" | "approval" | "published";
export type ItemStatus = "draft" | "in_review" | "approved" | "published";
export const CAMPAIGN_STAGES: { id: CampaignStage; label: string }[] = [
  { id: "brief", label: "الأسئلة" },
  { id: "strategy", label: "بطاقة القرار" },
  { id: "content", label: "الإنتاج" },
  { id: "visuals", label: "المراجعة" },
  { id: "approval", label: "الموافقات" },
  { id: "published", label: "النشر والتقييم" },
];
export const STATUS_LABELS: Record<ItemStatus, string> = {
  draft: "لسه ما اتنتجش",
  in_review: "مستني موافقتك",
  approved: "معتمد",
  published: "اتجدول (محاكاة)",
};
export const uid = () => crypto.randomUUID();
export const money = (n: number) => `EGP ${Math.round(n).toLocaleString("en-US")}`;

export type SourceBadge =
  | "from-you" | "from-account" | "from-market" | "inference" | "assumption";
export const BADGE_LABELS: Record<SourceBadge, string> = {
  "from-you": "منك",
  "from-account": "من حسابك",
  "from-market": "من السوق",
  inference: "استنتاجنا",
  assumption: "افتراض محتاج تأكيد",
};
export interface Assumption {
  id: string; label: string; value: string; badge: SourceBadge; detail: string;
}
export interface IntakeState {
  step: number; // 0..3 questions, 4 done
  sell: string; audience: string; goal: string; ceiling: number;
  skipped: string[]; suggested?: boolean;
}
export interface ApprovalItem {
  id: string; projectId: string; node: string; title: string;
  description: string; status: ItemStatus; version: number;
  createdAt: string; resolvedAt?: string;
  copy?: string; design?: string; roundsLeft?: number;
  rejectReason?: string; scheduledAt?: string;
}
export interface ActivityStep {
  id: string; role: string; label: string;
  state: "pending" | "active" | "done"; startedAt?: string; finishedAt?: string;
}
export interface ChecklistState { seen: boolean; completed: string[] }
export type CreativeArtifact = "headline" | "body" | "image";
export interface CreativeVersion {
  id: string; artifact: CreativeArtifact; version: number; value: string;
  source: "seed" | "edit" | "regenerate" | "live"; createdAt: string;
}
export interface CreativeState {
  versions: Record<CreativeArtifact, CreativeVersion[]>;
  selected: Record<CreativeArtifact, string>;
}
export const IMAGE_STYLES = ["cup-autumn", "cup-sunset", "cup-night"] as const;
export interface DemoBeat {
  role: string; label: string; text: string; stage: CampaignStage;
  nodes?: Record<string, ItemStatus>;
}
// One client-facing voice (FR-059): beats never name specialist roles.
export const DEMO_BEATS: DemoBeat[] = [
  { role: "daemon", label: "بنجهز خطتك", text: "تمام، بنجهز الخطة على أساس إجاباتك. دي محاكاة تجريبية، ومفيش بحث حقيقي اشتغل لسه.", stage: "content" },
  { role: "daemon", label: "بنجهز خطتك", text: "جهزنا 3 بوستات تجريبية من إجاباتك، كل بوست النص والتصميم مع بعض.", stage: "visuals" },
  { role: "daemon", label: "بنجهز خطتك", text: "البوستات جاهزة لمراجعتك. مفيش حاجة هتتنشر أو تتصرف من غير موافقتك، وإطلاق الإعلانات له موافقة لوحده.", stage: "approval" },
];
export type LiveChange =
  | { kind: "budget"; amount: number }
  | { kind: "days"; days: number }
  | { kind: "language"; language: OutputLanguage }
  | { kind: "reel"; enabled: boolean }
  | { kind: "copy"; lines: string[] }
  | { kind: "visual"; description: string };
export interface LiveResult { reply: string; changes: LiveChange[] }
export interface PendingChange {
  kind: "budget" | "days" | "language" | "reel";
  label: string; before: string; after: string;
  amount?: number; days?: number; language?: OutputLanguage; enabled?: boolean;
}
export interface AdLaunch {
  status: "draft" | "in_review" | "approved" | "launched";
  account: string; creative: string; targeting: string;
  startDate: string; endDate: string; dailyCap: number; totalCap: number;
  destination: string; approvedAt?: string;
}
export interface FlowState {
  intake: IntakeState;
  assumptions: Assumption[];
  decisionConfirmed: boolean;
  sourcesUnlocked: boolean;
  scheduled: boolean;
  adLaunch: AdLaunch;
  pendingChange?: PendingChange;
  sample: boolean;
}

function postCopy(brand: string, sell: string, i: number) {
  const thing = sell.trim() || "منتجاتنا";
  return [
    `أهلًا بيكم في ${brand}. ${thing} عندنا معمولة عشان يومكم يبقى أسهل. ابعتولنا رسالة واعرفوا التفاصيل.`,
    `بتدوروا على ${thing}؟ في ${brand} هتلاقوا اختيارات تناسبكم، من غير وعود كبيرة — تعالوا شوفوا بنفسكم.`,
    `سؤال بيتكرر عندنا في ${brand}: إيه أنسب اختيار؟ ابعتولنا وهنرد عليكم بالتفاصيل والأسعار المؤكدة.`,
  ][i];
}
export function seedApprovals(
  projectId: string, version: number, brand = "براندك", sell = "",
  status: ItemStatus = "draft",
): ApprovalItem[] {
  return [0, 1, 2].map((i) => ({
    id: uid(), projectId, node: `post-${i + 1}`,
    title: `بوست ${i + 1} — فيسبوك وإنستجرام`,
    description: postCopy(brand, sell, i),
    copy: postCopy(brand, sell, i),
    design: `تصميم بوست ${i + 1}: صورة ${brand} مع عنوان قصير وشعار البراند`,
    status, version, roundsLeft: 2, createdAt: new Date().toISOString(),
  }));
}
export function seedActivity(): ActivityStep[] {
  return DEMO_BEATS.map((b) => ({ id: b.role + b.label, role: b.role, label: b.label, state: "pending" as const }));
}
export function seedCreative(projectName: string, sell = ""): CreativeState {
  const at = new Date().toISOString();
  const make = (artifact: CreativeArtifact, value: string): CreativeVersion =>
    ({ id: uid(), artifact, version: 1, value, source: "seed", createdAt: at });
  const headline = make("headline", `${projectName}\nأهلًا بيكم`);
  const body = make("body", postCopy(projectName, sell, 0));
  const image = make("image", IMAGE_STYLES[0]);
  return {
    versions: { headline: [headline], body: [body], image: [image] },
    selected: { headline: headline.id, body: body.id, image: image.id },
  };
}
export function creativeValue(project: Project, artifact: CreativeArtifact) {
  const list = project.creative.versions[artifact];
  return (list.find((v) => v.id === project.creative.selected[artifact]) ?? list.at(-1))?.value ?? "";
}
/** Any edit resets affected approvals (FR-069/FR-078, demo default: all material). */
export function resetApprovals(project: Project, nodes?: string[]): Project {
  const next = structuredClone(project);
  next.approvals = next.approvals.map((item) =>
    item.status === "approved" && (!nodes || nodes.includes(item.node))
      ? { ...item, status: "in_review" as ItemStatus, resolvedAt: undefined, scheduledAt: undefined }
      : item);
  if (next.approvals.some((i) => i.status !== "approved")) {
    next.flow.scheduled = false;
    if (next.stage === "published") next.stage = "approval";
  }
  if (next.flow.adLaunch.status === "approved" || next.flow.adLaunch.status === "launched")
    next.flow.adLaunch = { ...next.flow.adLaunch, status: "in_review", approvedAt: undefined };
  next.plan.approvedVersion = 0;
  return next;
}
function syncCreativeApproval(project: Project, artifact: CreativeArtifact): Project {
  let next = structuredClone(project);
  const value = creativeValue(next, artifact);
  // Preview text == approval text (audit attack 4).
  next.approvals = next.approvals.map((item, i) =>
    i === 0
      ? { ...item, copy: artifact === "body" ? value : item.copy, description: artifact === "body" ? value : item.description }
      : item);
  next = resetApprovals(next, [next.approvals[0]?.node ?? "post-1"]);
  return next;
}
export function editCreative(project: Project, artifact: CreativeArtifact, value: string,
  source: CreativeVersion["source"] = "edit"): Project {
  const trimmed = value.trim();
  if (!trimmed) return project;
  const list = project.creative.versions[artifact];
  const version: CreativeVersion = {
    id: uid(), artifact, version: list.length + 1, value: trimmed, source,
    createdAt: new Date().toISOString(),
  };
  const next: Project = {
    ...project,
    creative: {
      versions: { ...project.creative.versions, [artifact]: [...list, version] },
      selected: { ...project.creative.selected, [artifact]: version.id },
    },
  };
  return syncCreativeApproval(next, artifact);
}
export function regenerateCreative(project: Project, artifact: CreativeArtifact): Project {
  const options: Record<CreativeArtifact, string[]> = {
    headline: [`${project.name}\nتعالوا شوفوا بنفسكم`, `${project.name}\nتفاصيل تهمكم`],
    body: [postCopy(project.name, project.flow.intake.sell, 1), postCopy(project.name, project.flow.intake.sell, 2)],
    image: [...IMAGE_STYLES],
  };
  const list = project.creative.versions[artifact];
  return editCreative(project, artifact, options[artifact][list.length % options[artifact].length], "regenerate");
}
export function selectCreativeVersion(project: Project, artifact: CreativeArtifact, id: string): Project {
  if (!project.creative.versions[artifact].some((v) => v.id === id)) return project;
  return syncCreativeApproval(
    { ...project, creative: { ...project.creative, selected: { ...project.creative.selected, [artifact]: id } } },
    artifact);
}
export const waitingApprovals = (p: Project) => p.approvals.filter((i) => i.status === "in_review");
export function projectStatus(project: Project): ItemStatus {
  if (project.flow.scheduled) return "published";
  if (waitingApprovals(project).length) return "in_review";
  if (project.approvals.length && project.approvals.every((i) => i.status === "approved" || i.status === "published")) return "approved";
  return "draft";
}
export interface Message { id: string; role: "user" | "agent"; text: string; version?: number; changed?: boolean }
export interface Conversation { id: string; title: string; seed?: "planning" | "creative"; messages: Message[]; draft: string }
export interface PlanChange { id: string; text: string; chatId: string; chatTitle: string; node: string; version: number; at: string }
export interface CampaignPlan {
  version: number; reel: boolean; budget: number; days: number;
  approvedVersion: number; language: OutputLanguage; changes: PlanChange[];
}
interface CanvasPoint { x: number; y: number }
export interface CanvasLayout {
  positions: Record<string, CanvasPoint>;
  viewport?: CanvasPoint & { zoom: number };
  size?: { width: number; height: number };
}
export const campaignCardPositions: Record<string, CanvasPoint> = {
  overview: { x: 0, y: 0 }, strategy: { x: -350, y: -190 }, copy: { x: 0, y: -260 },
  visual: { x: 350, y: -170 }, reel: { x: 350, y: 170 }, schedule: { x: 0, y: 250 },
  learning: { x: -350, y: 160 },
};
export interface Project {
  id: string; name: string; campaign: string; market: string; brief: string;
  createdAt: string; activeChat: string; chats: Conversation[];
  plan: CampaignPlan; canvasLayout: CanvasLayout; stage: CampaignStage;
  approvals: ApprovalItem[]; activity: ActivityStep[]; checklist: ChecklistState;
  creative: CreativeState; flow: FlowState;
}
export interface WorkspaceData {
  schema: 2; selectedProject: string; projects: Project[];
  accountType: AccountType; displayName: string;
}
export const STORAGE_KEY = "daemon.workspace.v2";

export function splitCeiling(ceiling: number) {
  // Example split only (not a price): 70/20/10, always sums to the ceiling.
  const ads = Math.round(ceiling * 0.7);
  const management = Math.round(ceiling * 0.2);
  const production = Math.max(0, ceiling - ads - management);
  return { ads, management, production };
}
export function defaultAssumptions(intake: IntakeState): Assumption[] {
  return [
    { id: uid(), label: "اللي بتبيعه", value: intake.sell || "لسه ما اتقالش — هنكتب من غير ادعاءات محددة", badge: intake.sell ? "from-you" : "assumption", detail: intake.sell ? "من إجابتك في الشات" : "محتاج تأكيد قبل النشر" },
    { id: uid(), label: "الجمهور والمكان", value: intake.audience || "جمهور عام في مصر (افتراض)", badge: intake.audience ? "from-you" : "assumption", detail: intake.audience ? "من إجابتك في الشات" : "عدّله لو مش دقيق" },
    { id: uid(), label: "هدف الحملة", value: intake.goal || "رسائل واستفسارات (افتراض)", badge: intake.goal ? "from-you" : "assumption", detail: intake.goal ? "من إجابتك في الشات" : "محتاج تأكيد" },
    { id: uid(), label: "السقف الشهري", value: intake.ceiling ? `${money(intake.ceiling)} شامل الإعلانات والإدارة والإنتاج والضريبة` : "لسه ما اتحددش", badge: "from-you", detail: "رقمك انت، ومش هنتعداه" },
    { id: uid(), label: "أرقام حسابك", value: "مفيش حساب مربوط في الديمو — مفيش أرقام حساب معروضة", badge: "from-account", detail: "الفترة: لا يوجد (محاكاة)" },
    { id: uid(), label: "إشارة من السوق", value: "محتوى قصير بالعامية بيشد الانتباه على فيسبوك وإنستجرام", badge: "from-market", detail: "تاريخ البحث: تجريبي في الديمو · النطاق: مصر · قوة الدليل: استكشافية" },
    { id: uid(), label: "استنتاجنا", value: "نبدأ بـ3 بوستات ونقيس الرسائل قبل ما نكبر", badge: "inference", detail: "السبب: سقفك وهدفك بيخلوا الاختبار الصغير أأمن" },
  ];
}
function emptyFlow(sample = false): FlowState {
  const intake: IntakeState = { step: 0, sell: "", audience: "", goal: "", ceiling: 0, skipped: [] };
  return {
    intake, assumptions: [], decisionConfirmed: false, sourcesUnlocked: false,
    scheduled: false, sample,
    adLaunch: {
      status: "draft", account: "حساب إعلاناتك على Meta (مش مربوط في الديمو)",
      creative: "بوست 1 المعتمد", targeting: "حسب الجمهور والمكان في بطاقة القرار",
      startDate: "بعد موافقة الإطلاق", endDate: "نهاية دورة الـ30 يوم",
      dailyCap: 0, totalCap: 0, destination: "رسائل صفحة فيسبوك / إنستجرام",
    },
  };
}
export function createProject(name: string, brief = "", language: OutputLanguage = "Egyptian Arabic", market = "مصر"): Project {
  const chatId = uid(), projectId = uid();
  return {
    id: projectId, name, campaign: `حملة ${name}`, market, brief,
    createdAt: new Date().toISOString(), activeChat: chatId,
    chats: [{ id: chatId, title: "بداية الحملة", messages: [], draft: "" }],
    plan: { version: 1, reel: false, budget: 0, days: 30, approvedVersion: 0, language, changes: [] },
    canvasLayout: { positions: {} }, stage: "brief",
    approvals: seedApprovals(projectId, 1, name),
    activity: seedActivity(), checklist: { seen: true, completed: [] },
    creative: seedCreative(name), flow: emptyFlow(),
  };
}
export function initialWorkspace(): WorkspaceData {
  // One clearly labelled scripted sample business (audit C8/A4-A6).
  const p = createProject("كافيه النيل (مثال تجريبي)");
  p.id = "sample-cafe";
  p.campaign = "دورة تجريبية — بيانات عينة";
  p.brief = "مثال تجريبي مكتوب مسبقًا لعرض الفلو، مش عميل حقيقي.";
  p.flow.sample = true;
  p.flow.intake = { step: 4, sell: "قهوة ومشروبات وحلويات", audience: "شباب وعائلات في مدينة نصر، القاهرة", goal: "رسائل واستفسارات عن المنيو", ceiling: 5000, skipped: [] };
  p.flow.assumptions = defaultAssumptions(p.flow.intake);
  p.flow.decisionConfirmed = true;
  p.flow.sourcesUnlocked = true;
  p.plan.budget = 5000;
  p.stage = "approval";
  p.approvals = seedApprovals(p.id, 1, "كافيه النيل", p.flow.intake.sell, "in_review");
  p.creative = seedCreative("كافيه النيل", p.flow.intake.sell);
  const split = splitCeiling(5000);
  p.flow.adLaunch = {
    ...p.flow.adLaunch, status: "in_review", totalCap: split.ads,
    dailyCap: Math.round(split.ads / 14),
    targeting: "مدينة نصر، القاهرة — 20 لـ45 سنة (مثال)",
  };
  return { schema: 2, selectedProject: p.id, projects: [p], accountType: "business", displayName: "براندك" };
}
export function readWorkspace(): WorkspaceData {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (value?.schema === 2 && Array.isArray(value.projects) && value.projects.length &&
        value.projects.every((p: Project) => p && p.id && p.name && Array.isArray(p.chats) && p.plan && p.flow && Array.isArray(p.approvals)))
      return { ...value, accountType: "business" };
  } catch { /* fall back to sample */ }
  return initialWorkspace();
}
export function completeStep(project: Project, step: string): Project {
  if (project.checklist.completed.includes(step)) return project;
  return { ...project, checklist: { ...project.checklist, completed: [...project.checklist.completed, step] } };
}
export function appendAgent(project: Project, chatId: string, text: string): Project {
  const next = structuredClone(project);
  const chat = next.chats.find((c) => c.id === chatId) || next.chats[0];
  chat.messages.push({ id: uid(), role: "agent", text }); chat.draft = "";
  return next;
}
export function recordChange(project: Project, chatId: string, node: string, text: string): Project {
  const next = structuredClone(project);
  next.plan.version++; next.plan.approvedVersion = 0;
  next.plan.changes.push({
    id: uid(), text, chatId,
    chatTitle: next.chats.find((c) => c.id === chatId)?.title || "بداية الحملة",
    node, version: next.plan.version, at: new Date().toISOString(),
  });
  return next;
}
/** Intake answer handling (A1). Returns updated project; UI renders next question. */
export function answerIntake(project: Project, answer: string, skipped = false): Project {
  let next = structuredClone(project);
  const intake = next.flow.intake;
  const chat = next.chats.find((c) => c.id === next.activeChat) || next.chats[0];
  const value = answer.trim();
  if (!skipped && value) chat.messages.push({ id: uid(), role: "user", text: value });
  if (skipped) {
    chat.messages.push({ id: uid(), role: "user", text: "مش عارف / تخطي" });
    intake.skipped.push(["sell", "audience", "goal", "ceiling"][intake.step]);
  }
  if (intake.step === 0 && !skipped) intake.sell = value;
  if (intake.step === 1 && !skipped) { intake.audience = value; next.market = value; }
  if (intake.step === 2 && !skipped) intake.goal = value;
  if (intake.step === 3 && !skipped) {
    const amount = Number(value.replace(/[^\d]/g, ""));
    if (amount >= 100) { intake.ceiling = amount; next.plan.budget = amount; }
  }
  intake.step = Math.min(4, intake.step + 1);
  if (intake.step >= 4) {
    next.flow.assumptions = defaultAssumptions(intake);
    next.stage = "strategy";
    const split = splitCeiling(intake.ceiling || 5000);
    next.flow.adLaunch.totalCap = split.ads;
    next.flow.adLaunch.dailyCap = Math.round(split.ads / 14);
    next.approvals = seedApprovals(next.id, next.plan.version, next.name, intake.sell);
    next.creative = seedCreative(next.name, intake.sell);
    chat.messages.push({ id: uid(), role: "agent", text: "تمام. دي الافتراضات اللي هنشتغل عليها وبطاقة القرار قبل أي دفع. عدّل أي افتراض، وبعد تأكيدك هنجهز البوستات للمراجعة. الأرقام مثال للعرض، مش سعر نهائي." });
  }
  chat.draft = "";
  next = completeStep(next, "intake");
  return next;
}
export function confirmDecision(project: Project): Project {
  let next = structuredClone(project);
  next.flow.decisionConfirmed = true;
  next.flow.sourcesUnlocked = true; // demo payment step (FR-030/UC-02)
  next.stage = "approval";
  next.approvals = next.approvals.map((i) => ({ ...i, status: "in_review" as ItemStatus }));
  next.flow.adLaunch.status = "in_review";
  next = completeStep(next, "decision");
  return appendAgent(next, next.activeChat,
    "اتأكدت بطاقة القرار (محاكاة دفع في الديمو، ومفيش فلوس اتحركت). المصادر الكاملة اتفتحت، والبوستات جاهزة لموافقتك بوست بوست أو كلها مرة واحدة. إطلاق الإعلانات لسه محتاج موافقة لوحده.");
}
export type ApprovalDecision = "approve" | "reject" | "edit";
export function decideApproval(project: Project, itemId: string, decision: ApprovalDecision, text?: string): Project {
  let next = structuredClone(project);
  const item = next.approvals.find((a) => a.id === itemId);
  if (!item) return next;
  if (decision === "approve") {
    // Guard C1: only in-review (produced) items can be approved.
    if (item.status !== "in_review") return next;
    item.status = "approved"; item.resolvedAt = new Date().toISOString();
    next = completeStep(next, "approve");
  } else if (decision === "reject") {
    if (item.status !== "in_review") return next;
    const reason = (text || "").trim() || "محتاج تعديل";
    item.rejectReason = reason;
    item.roundsLeft = Math.max(0, (item.roundsLeft ?? 2) - 1);
    item.copy = `${item.copy || item.description}\n(اتعدل حسب ملاحظتك: ${reason})`;
    item.description = item.copy;
    item.status = "in_review"; item.resolvedAt = undefined;
    next = appendAgent(next, next.activeChat,
      `تمام، عدّلنا ${item.title} حسب سبب الرفض. دي جولة تعديل اتحسبت، وفاضل ${item.roundsLeft} من 2. أخطاء Daemon نفسها ما بتتحسبش من جولاتك.`);
  } else if (text?.trim()) {
    item.copy = text.trim(); item.description = text.trim();
    if (item.status === "approved") { item.status = "in_review"; item.resolvedAt = undefined; }
    next.flow.scheduled = false;
    next = appendAgent(next, next.activeChat,
      "راجعت تعديلك. أي تعديل بعد الموافقة بيرجع البوست للمراجعة ومحتاج موافقة جديدة قبل النشر، عشان اللي يتنشر يكون اللي شفته بالظبط.");
  }
  next = recordChange(next, next.activeChat, item.node,
    decision === "approve" ? `${item.title} اتوافق عليه` :
    decision === "reject" ? `${item.title} اترفض واتعدل` : `${item.title} اتعدل`);
  if (next.approvals.every((a) => a.status === "approved")) next.plan.approvedVersion = next.plan.version;
  return next;
}
export function approveAllPosts(project: Project): Project {
  // Approve-all covers content posts only, never ad launch (FR-065/076).
  let next = structuredClone(project);
  let changed = false;
  next.approvals = next.approvals.map((i) => {
    if (i.status === "in_review") { changed = true; return { ...i, status: "approved" as ItemStatus, resolvedAt: new Date().toISOString() }; }
    return i;
  });
  if (changed) next = completeStep(next, "approve");
  return next;
}
export function scheduleApprovedPosts(project: Project): Project {
  // Re-check at click time (C1): every post must be approved right now.
  if (!project.approvals.length || !project.approvals.every((i) => i.status === "approved")) return project;
  const next = structuredClone(project);
  next.flow.scheduled = true; next.stage = "published";
  next.approvals = next.approvals.map((i) => ({ ...i, status: "published" as ItemStatus, scheduledAt: "حسب الجدول المعتمد (محاكاة)" }));
  return appendAgent(next, next.activeChat,
    "اتجدولت البوستات المعتمدة (محاكاة — مفيش حساب مربوط ومفيش نشر حقيقي). ده ما شغّلش أي إعلان؛ إطلاق الإعلانات له بطاقة وموافقة لوحده.");
}
export const publishCampaign = scheduleApprovedPosts;
export function approveAdLaunch(project: Project): Project {
  if (project.flow.adLaunch.status !== "in_review") return project;
  if (!project.approvals.some((i) => i.status === "approved" || i.status === "published")) return project;
  const next = structuredClone(project);
  next.flow.adLaunch.status = "launched";
  next.flow.adLaunch.approvedAt = new Date().toISOString();
  return appendAgent(next, next.activeChat,
    "اتوافق على إطلاق الإعلان لوحده (محاكاة — مفيش صرف حقيقي). أي تغيير صرف بعد كده هيرجعلك لموافقة جديدة.");
}
/** Propose, never silently apply, plan changes (C5). */
export function proposeChange(project: Project, change: PendingChange): Project {
  const next = structuredClone(project);
  next.flow.pendingChange = change;
  return appendAgent(next, next.activeChat,
    `اقتراح تغيير: ${change.label} من ${change.before} لـ ${change.after}. مش هيتطبق غير بتأكيدك، ولو اتطبق الموافقات المتأثرة هترجع للمراجعة.`);
}
export function confirmPendingChange(project: Project): Project {
  const pending = project.flow.pendingChange;
  if (!pending) return project;
  let next = structuredClone(project);
  if (pending.kind === "budget" && pending.amount) {
    next.plan.budget = pending.amount; next.flow.intake.ceiling = pending.amount;
    const split = splitCeiling(pending.amount);
    next.flow.adLaunch.totalCap = split.ads;
    next.flow.adLaunch.dailyCap = Math.round(split.ads / 14);
  }
  if (pending.kind === "days" && pending.days) next.plan.days = pending.days;
  if (pending.kind === "language" && pending.language) next.plan.language = pending.language;
  if (pending.kind === "reel") next.plan.reel = Boolean(pending.enabled);
  next.flow.pendingChange = undefined;
  next = resetApprovals(next);
  next = recordChange(next, next.activeChat, "overview", `${pending.label}: ${pending.before} ← ${pending.after}`);
  return appendAgent(next, next.activeChat,
    "اتطبق التغيير بعد تأكيدك، والموافقات المتأثرة رجعت للمراجعة. مفيش نشر أو صرف على نسخة ما شفتهاش.");
}
export function cancelPendingChange(project: Project): Project {
  const next = structuredClone(project);
  next.flow.pendingChange = undefined;
  return appendAgent(next, next.activeChat, "تمام، ما طبّقناش التغيير.");
}
const arabicDigits = (s: string) => s.replace(/[٠-٩]/g, (x) => String("٠١٢٣٤٥٦٧٨٩".indexOf(x)));
export function applyDemoRequest(project: Project, text: string): Project {
  const normalized = arabicDigits(text);
  const chatId = project.activeChat;
  const withUser = (p: Project) => {
    const n = structuredClone(p);
    const c = n.chats.find((x) => x.id === chatId) || n.chats[0];
    c.messages.push({ id: uid(), role: "user", text }); c.draft = "";
    return n;
  };
  if (project.flow.intake.step < 4) return answerIntake(project, text);
  const budget = normalized.match(/(?:budget|ميزاني[ةه]?|سقف|الصرف)(?:\s|\p{L}|[:=])*?([\d,]+)/iu);
  if (budget) {
    const amount = Number(budget[1].replace(/,/g, ""));
    if (amount >= 100 && amount <= 1000000 && amount !== project.plan.budget)
      return proposeChange(withUser(project), {
        kind: "budget", label: "السقف الشهري الشامل", amount,
        before: money(project.plan.budget), after: money(amount),
      });
  }
  const duration = normalized.match(/(\d+)\s*(?:days|يوم|أيام)/i);
  if (duration) {
    const days = Number(duration[1]);
    if (days >= 7 && days <= 90 && days !== project.plan.days)
      return proposeChange(withUser(project), {
        kind: "days", label: "مدة الدورة", days,
        before: `${project.plan.days} يوم`, after: `${days} يوم`,
      });
  }
  if (/reel|ريل/i.test(text)) {
    const remove = /remove|delete|حذف|احذف|شيل|الغ[يى]/i.test(text);
    if (!remove && !project.plan.reel)
      return appendAgent(withUser(project), chatId,
        "الريل شغل إضافي بره الباقة: سعره وعدد محاولاته بيتحددوا ويتوافق عليهم قبل الإنتاج، فمش هضيفه بضغطة واحدة.");
    if (remove && project.plan.reel)
      return proposeChange(withUser(project), {
        kind: "reel", label: "الريل الإضافي", enabled: false, before: "موجود", after: "متشال",
      });
  }
  if (/language|output|لغ[ةه]|اكتب/i.test(text)) {
    const language: OutputLanguage | undefined =
      /egyptian|مصري/i.test(text) ? "Egyptian Arabic" :
      /english|إنجليزي|انجليزي/i.test(text) ? "English" :
      /arabic|عربي/i.test(text) ? "Arabic" : undefined;
    if (language && language !== project.plan.language)
      return proposeChange(withUser(project), {
        kind: "language", label: "لغة المخرجات", language,
        before: project.plan.language, after: language,
      });
  }
  return appendAgent(withUser(project), chatId,
    "رسالتك اتسجلت. أنا الموديل الأساسي اللي بتكلمه، وبشتغل في التسويق والحملة وحسابك بس. جرّب تطلب تغيير السقف أو المدة، وهقترحه عليك قبل ما يطبق. دي محاكاة تجريبية.");
}
export function startSequence(project: Project, chatId: string, text: string): Project {
  const next = structuredClone(project);
  const chat = next.chats.find((c) => c.id === chatId) || next.chats[0];
  chat.messages.push({ id: uid(), role: "user", text }); chat.draft = "";
  next.activity = seedActivity().map((s, i) => i === 0 ? { ...s, state: "active" as const, startedAt: new Date().toISOString() } : s);
  return next;
}
export function applyBeat(project: Project, chatId: string, index: number, finalText?: string): Project {
  const beat = DEMO_BEATS[index];
  if (!beat) return project;
  const next = structuredClone(project);
  const final = index === DEMO_BEATS.length - 1;
  next.activity = DEMO_BEATS.map((b, i) => ({
    id: b.role + b.label, role: b.role, label: b.label,
    state: i < index || (i === index && final) ? "done" as const : i === index ? "active" as const : "pending" as const,
  }));
  if (final) {
    next.stage = "approval";
    next.approvals = next.approvals.map((i) => ({ ...i, status: "in_review" as ItemStatus }));
    next.flow.adLaunch.status = "in_review";
  }
  const chat = next.chats.find((c) => c.id === chatId) || next.chats[0];
  chat.messages.push({ id: uid(), role: "agent", text: final && finalText ? finalText : beat.text });
  return next;
}
export function applyLiveChanges(project: Project, changes: LiveChange[]): Project {
  // Live-agent changes become proposals, never silent applies (C5/FR-027).
  let next = project;
  for (const change of changes) {
    if (!change || typeof change !== "object") continue;
    if (change.kind === "budget" && Number.isFinite(change.amount))
      next = proposeChange(next, { kind: "budget", label: "السقف الشهري الشامل", amount: Math.round(change.amount), before: money(next.plan.budget), after: money(change.amount) });
    else if (change.kind === "days" && Number.isInteger(change.days))
      next = proposeChange(next, { kind: "days", label: "مدة الدورة", days: change.days, before: `${next.plan.days} يوم`, after: `${change.days} يوم` });
    else if (change.kind === "language")
      next = proposeChange(next, { kind: "language", label: "لغة المخرجات", language: change.language, before: next.plan.language, after: change.language });
    else if (change.kind === "reel" && change.enabled)
      next = appendAgent(next, next.activeChat, "الريل شغل إضافي بسعر وموافقة قبل الإنتاج، فمش هيتضاف تلقائيًا.");
    else if (change.kind === "copy" && change.lines?.length) {
      next = editCreative(next, "body", change.lines[0], "live");
      if (change.lines[1]) next = editCreative(next, "headline", change.lines[1], "live");
    } else if (change.kind === "visual" && change.description?.trim()) {
      const style = /night|evening|dark/i.test(change.description) ? IMAGE_STYLES[2]
        : /sunset|warm|golden/i.test(change.description) ? IMAGE_STYLES[1] : IMAGE_STYLES[0];
      next = editCreative(next, "image", style, "live");
    }
  }
  return next;
}
export function applyLiveResult(project: Project, chatId: string, text: string, result: LiveResult): Project {
  let next = structuredClone(project);
  const chat = next.chats.find((c) => c.id === chatId) || next.chats[0];
  chat.messages.push({ id: uid(), role: "user", text }, { id: uid(), role: "agent", text: result.reply, changed: result.changes.length > 0 });
  chat.draft = "";
  next = applyLiveChanges(next, result.changes);
  return next;
}
