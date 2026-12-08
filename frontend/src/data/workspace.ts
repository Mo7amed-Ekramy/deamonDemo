export type AccountType = "business" | "agency";
export type OutputLanguage = "Egyptian Arabic" | "Arabic" | "English";
export function directionFor(language: OutputLanguage) {
  return language === "English" ? "ltr" : "rtl";
}

export type CampaignStage =
  | "brief"
  | "strategy"
  | "content"
  | "visuals"
  | "approval"
  | "published";
export type ItemStatus = "draft" | "in_review" | "approved" | "published";

export const CAMPAIGN_STAGES: { id: CampaignStage; label: string }[] = [
  { id: "brief", label: "Brief" },
  { id: "strategy", label: "Strategy" },
  { id: "content", label: "Content" },
  { id: "visuals", label: "Visuals" },
  { id: "approval", label: "Approval" },
  { id: "published", label: "Published" },
];

export const STATUS_LABELS: Record<ItemStatus, string> = {
  draft: "Draft",
  in_review: "In Review",
  approved: "Approved",
  published: "Published",
};

export interface ApprovalItem {
  id: string;
  projectId: string;
  node: string;
  title: string;
  description: string;
  status: ItemStatus;
  version: number;
  createdAt: string;
  resolvedAt?: string;
}

export interface ActivityStep {
  id: string;
  role: string;
  label: string;
  state: "pending" | "active" | "done";
  startedAt?: string;
  finishedAt?: string;
}

export interface ChecklistState {
  seen: boolean;
  completed: string[];
}

export type CreativeArtifact = "headline" | "body" | "image";
export interface CreativeVersion {
  id: string;
  artifact: CreativeArtifact;
  version: number;
  value: string;
  source: "seed" | "edit" | "regenerate" | "live";
  createdAt: string;
}
export interface CreativeState {
  versions: Record<CreativeArtifact, CreativeVersion[]>;
  selected: Record<CreativeArtifact, string>;
}

export const IMAGE_STYLES = ["cup-autumn", "cup-sunset", "cup-night"] as const;

export interface DemoBeat {
  role: string;
  label: string;
  text: string;
  stage: CampaignStage;
  nodes?: Record<string, ItemStatus>;
}

export const DEMO_BEATS: DemoBeat[] = [
  {
    role: "Researcher",
    label: "Researching the audience",
    text: "I’ve mapped the autumn moment in Cairo and the audiences most likely to connect with a warm, local message.",
    stage: "strategy",
  },
  {
    role: "Strategist",
    label: "Shaping the direction",
    text: "The direction is set: a small autumn ritual, told in the language people actually use every day.",
    stage: "content",
  },
  {
    role: "Writer",
    label: "Writing the copy",
    text: "Three Egyptian Arabic captions are drafted, with a short hook and a clear invitation to discover more.",
    stage: "visuals",
  },
  {
    role: "Designer",
    label: "Preparing the visuals",
    text: "Feed and story concepts are ready. The copy and visuals are now waiting for your review.",
    stage: "visuals",
    nodes: { copy: "in_review", visual: "in_review" },
  },
  {
    role: "Approver",
    label: "Assembling the plan",
    text: "The strategy and schedule are assembled too. Everything that needs a decision is in your approvals inbox — nothing launches until you approve it.",
    stage: "approval",
    nodes: { strategy: "in_review", schedule: "in_review" },
  },
];

export type LiveChange =
  | { kind: "budget"; amount: number }
  | { kind: "days"; days: number }
  | { kind: "language"; language: OutputLanguage }
  | { kind: "reel"; enabled: boolean }
  | { kind: "copy"; lines: string[] }
  | { kind: "visual"; description: string };

export interface LiveResult {
  reply: string;
  changes: LiveChange[];
}

export function seedApprovals(projectId: string, version: number): ApprovalItem[] {
  const shared = {
    projectId,
    status: "draft" as ItemStatus,
    version,
    createdAt: new Date().toISOString(),
  };
  return [
    { ...shared, id: uid(), node: "strategy", title: "Campaign strategy", description: "Warm, local autumn direction for Cairo" },
    { ...shared, id: uid(), node: "copy", title: "Ad copy", description: "3 captions in the selected output language" },
    { ...shared, id: uid(), node: "visual", title: "Visual concepts", description: "Feed and story creative direction" },
    { ...shared, id: uid(), node: "schedule", title: "Publishing schedule", description: "Two-week rollout with key moments" },
  ];
}

export function seedActivity(): ActivityStep[] {
  return DEMO_BEATS.map((beat) => ({
    id: beat.role,
    role: beat.role,
    label: beat.label,
    state: "pending" as const,
  }));
}

export function isKickoff(text: string) {
  return /launch|autumn|campaign|حملة|خريف|اطلق|ابدأ/i.test(text);
}

export function seedCreative(projectName: string): CreativeState {
  const at = new Date().toISOString();
  const make = (
    artifact: CreativeArtifact,
    value: string,
  ): CreativeVersion => ({
    id: uid(),
    artifact,
    version: 1,
    value,
    source: "seed",
    createdAt: at,
  });
  const headline = make("headline", "A little pause.\nA little autumn.");
  const body = make(
    "body",
    `وسط زحمة اليوم، خدلك لحظة بطعم الخريف ☕ جديد الموسم مستنيك في ${projectName}.`,
  );
  const image = make("image", IMAGE_STYLES[0]);
  return {
    versions: { headline: [headline], body: [body], image: [image] },
    selected: { headline: headline.id, body: body.id, image: image.id },
  };
}

export function creativeValue(project: Project, artifact: CreativeArtifact) {
  const list = project.creative.versions[artifact];
  return (
    list.find((version) => version.id === project.creative.selected[artifact]) ??
    list.at(-1)
  )?.value ?? "";
}

function syncCreativeApproval(
  project: Project,
  artifact: CreativeArtifact,
): Project {
  const next = structuredClone(project);
  const node = artifact === "image" ? "visual" : "copy";
  const item = next.approvals.find((approval) => approval.node === node);
  if (item) {
    item.description = creativeValue(next, artifact).replace(/\n/g, " ");
    if (item.status === "approved") item.status = "in_review";
  }
  return next;
}

export function editCreative(
  project: Project,
  artifact: CreativeArtifact,
  value: string,
  source: CreativeVersion["source"] = "edit",
): Project {
  const trimmed = value.trim();
  if (!trimmed) return project;
  const list = project.creative.versions[artifact];
  const next = {
    ...project,
    creative: {
      versions: {
        ...project.creative.versions,
        [artifact]: [
          ...list,
          {
            id: uid(),
            artifact,
            version: list.length + 1,
            value: trimmed,
            source,
            createdAt: new Date().toISOString(),
          },
        ],
      },
      selected: { ...project.creative.selected, [artifact]: "" },
    },
  };
  next.creative.selected[artifact] =
    next.creative.versions[artifact].at(-1)!.id;
  return syncCreativeApproval(next, artifact);
}

const REGENERATED: Record<CreativeArtifact, string[]> = {
  headline: [
    "Your day.\nA little too fast.",
    "Make room.\nMake it autumn.",
    "A warmer way\nto slow down.",
  ],
  body: [
    "دوشة، مشاوير، وزحمة طول اليوم؟ خدلك لحظة مع مشروبك الخريفي المفضل.",
    "جديد الموسم مستنيك: طعم دافي ووقت لنفسك في وسط الزحمة.",
    "قهوة، صحبة، ومزاج خريفي. جديد الموسم مستنيك في وسط الزحمة.",
  ],
  image: [...IMAGE_STYLES],
};

export function regenerateCreative(
  project: Project,
  artifact: CreativeArtifact,
): Project {
  const list = project.creative.versions[artifact];
  const options = REGENERATED[artifact];
  const value = options[list.length % options.length];
  return editCreative(project, artifact, value, "regenerate");
}

export function selectCreativeVersion(
  project: Project,
  artifact: CreativeArtifact,
  id: string,
): Project {
  if (!project.creative.versions[artifact].some((version) => version.id === id))
    return project;
  const next = {
    ...project,
    creative: {
      ...project.creative,
      selected: { ...project.creative.selected, [artifact]: id },
    },
  };
  return syncCreativeApproval(next, artifact);
}

export function waitingApprovals(project: Project) {
  return project.approvals.filter((item) => item.status === "in_review");
}

export function projectStatus(project: Project): ItemStatus {
  if (project.stage === "published") return "published";
  if (waitingApprovals(project).length) return "in_review";
  if (
    project.approvals.length > 0 &&
    project.approvals.every((item) => item.status === "approved")
  )
    return "approved";
  return "draft";
}

export interface Message {
  id: string;
  role: "user" | "agent";
  text: string;
  version?: number;
  changed?: boolean;
}
export interface Conversation {
  id: string;
  title: string;
  seed?: "planning" | "creative";
  messages: Message[];
  draft: string;
}
export interface PlanChange {
  id: string;
  text: string;
  chatId: string;
  chatTitle: string;
  node: string;
  version: number;
  at: string;
}
export interface CampaignPlan {
  version: number;
  reel: boolean;
  budget: number;
  days: number;
  approvedVersion: number;
  language: OutputLanguage;
  changes: PlanChange[];
}
interface CanvasPoint {
  x: number;
  y: number;
}
export interface CanvasLayout {
  positions: Record<string, CanvasPoint>;
  viewport?: CanvasPoint & { zoom: number };
  size?: { width: number; height: number };
}
export const campaignCardPositions: Record<string, CanvasPoint> = {
  overview: { x: 0, y: 0 },
  strategy: { x: -350, y: -190 },
  copy: { x: 0, y: -260 },
  visual: { x: 350, y: -170 },
  reel: { x: 350, y: 170 },
  schedule: { x: 0, y: 250 },
  learning: { x: -350, y: 160 },
};
export interface Project {
  id: string;
  name: string;
  campaign: string;
  market: string;
  brief: string;
  createdAt: string;
  activeChat: string;
  chats: Conversation[];
  plan: CampaignPlan;
  canvasLayout: CanvasLayout;
  stage: CampaignStage;
  approvals: ApprovalItem[];
  activity: ActivityStep[];
  checklist: ChecklistState;
  creative: CreativeState;
}
export interface WorkspaceData {
  schema: 1;
  selectedProject: string;
  projects: Project[];
  accountType: AccountType;
  displayName: string;
}
export const STORAGE_KEY = "daemon.workspace.v1";
export const uid = () => crypto.randomUUID();
export const money = (n: number) => `EGP ${n.toLocaleString("en-US")}`;

export function createProject(
  name: string,
  brief: string,
  language: OutputLanguage,
  market = "Cairo, Egypt",
): Project {
  const chatId = uid();
  const projectId = uid();
  return {
    id: projectId,
    name,
    campaign: `${name} campaign`,
    market,
    brief,
    createdAt: new Date().toISOString(),
    activeChat: chatId,
    chats: [
      { id: chatId, title: "Campaign planning", messages: [], draft: "" },
    ],
    plan: {
      version: 1,
      reel: false,
      budget: 3000,
      days: 14,
      approvedVersion: 0,
      language,
      changes: [],
    },
    canvasLayout: { positions: {} },
    stage: "brief",
    approvals: seedApprovals(projectId, 1),
    activity: seedActivity(),
    checklist: { seen: true, completed: [] },
    creative: seedCreative(name),
  };
}
export function initialWorkspace(): WorkspaceData {
  const project = createProject(
    "Morrow Coffee",
    "Launch our autumn drinks with a warm, local Instagram campaign.",
    "Egyptian Arabic",
  );
  project.id = "morrow-coffee";
  project.approvals = project.approvals.map((item) => ({
    ...item,
    projectId: project.id,
  }));
  project.campaign = "Autumn launch";
  project.chats[0].seed = "planning";
  project.chats.push({
    id: "creative-review",
    title: "Creative review",
    seed: "creative",
    messages: [],
    draft: "",
  });
  const second = createProject(
    "Nile Bites",
    "Launch a weekend brunch campaign with warm local copy.",
    "Egyptian Arabic",
  );
  second.id = "nile-bites";
  second.campaign = "Weekend brunch";
  second.approvals = second.approvals.map((item) => ({
    ...item,
    projectId: second.id,
  }));
  return {
    schema: 1,
    selectedProject: project.id,
    projects: [project, second],
    accountType: "agency",
    displayName: "North Studio",
  };
}
type StoredProject = Omit<
  Project,
  "canvasLayout" | "stage" | "approvals" | "activity" | "checklist" | "creative"
> & {
  canvasLayout?: unknown;
  stage?: unknown;
  approvals?: unknown;
  activity?: unknown;
  checklist?: unknown;
  creative?: unknown;
};

function validProject(value: unknown): value is StoredProject {
  if (!value || typeof value !== "object") return false;
  const p = value as StoredProject;
  return (
    typeof p.id === "string" &&
    typeof p.name === "string" &&
    typeof p.campaign === "string" &&
    Array.isArray(p.chats) &&
    p.chats.length > 0 &&
    p.chats.every(
      (c) =>
        typeof c.id === "string" &&
        typeof c.title === "string" &&
        Array.isArray(c.messages) &&
        c.messages.every(
          (m) =>
            typeof m.text === "string" && ["agent", "user"].includes(m.role),
        ),
    ) &&
    !!p.plan &&
    Number.isInteger(p.plan.version) &&
    p.plan.version > 0 &&
    Number.isFinite(p.plan.budget) &&
    p.plan.budget >= 100 &&
    Number.isFinite(p.plan.days) &&
    p.plan.days >= 7 &&
    p.plan.days <= 90 &&
    typeof p.plan.reel === "boolean" &&
    Number.isInteger(p.plan.approvedVersion) &&
    ["Egyptian Arabic", "Arabic", "English"].includes(p.plan.language) &&
    Array.isArray(p.plan.changes)
  );
}

function isCanvasPoint(value: unknown): value is CanvasPoint {
  return (
    value !== null &&
    typeof value === "object" &&
    "x" in value &&
    "y" in value &&
    Number.isFinite(value.x) &&
    Number.isFinite(value.y)
  );
}

function isStage(value: unknown): value is CampaignStage {
  return (
    typeof value === "string" &&
    CAMPAIGN_STAGES.some((stage) => stage.id === value)
  );
}

function isStatus(value: unknown): value is ItemStatus {
  return typeof value === "string" && Object.hasOwn(STATUS_LABELS, value);
}

function isApprovals(value: unknown): value is ApprovalItem[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        !!item &&
        typeof item.id === "string" &&
        typeof item.node === "string" &&
        typeof item.title === "string" &&
        typeof item.description === "string" &&
        isStatus(item.status) &&
        Number.isInteger(item.version),
    )
  );
}

function isActivity(value: unknown): value is ActivityStep[] {
  return (
    Array.isArray(value) &&
    value.every(
      (step) =>
        !!step &&
        typeof step.id === "string" &&
        typeof step.role === "string" &&
        typeof step.label === "string" &&
        ["pending", "active", "done"].includes(step.state),
    )
  );
}

function readChecklist(value: unknown): ChecklistState {
  if (
    value &&
    typeof value === "object" &&
    Array.isArray((value as ChecklistState).completed)
  )
    return {
      seen: true,
      completed: (value as ChecklistState).completed.filter(
        (step): step is string => typeof step === "string",
      ),
    };
  return { seen: true, completed: [] };
}

function readCreative(value: unknown, projectName: string): CreativeState {
  if (value && typeof value === "object") {
    const candidate = value as CreativeState;
    const artifacts: CreativeArtifact[] = ["headline", "body", "image"];
    if (
      artifacts.every(
        (artifact) =>
          Array.isArray(candidate.versions?.[artifact]) &&
          candidate.versions[artifact].every(
            (version) =>
              version &&
              typeof version.id === "string" &&
              typeof version.value === "string" &&
              Number.isInteger(version.version),
          ) &&
          typeof candidate.selected?.[artifact] === "string",
      )
    )
      return candidate;
  }
  return seedCreative(projectName);
}

function readCanvasLayout(id: string, value?: unknown): CanvasLayout {
  if (value === undefined) {
    try {
      value = JSON.parse(localStorage.getItem(`daemon.canvas.v1:${id}`) || "null");
    } catch {
      return { positions: {} };
    }
  }
  const layout = value as Partial<CanvasLayout> | null;
  const { viewport, size } = layout ?? {};
  const validated: CanvasLayout = {
    positions: Object.fromEntries(
      Object.entries(layout?.positions ?? {}).filter(
        ([id, point]) =>
          Object.hasOwn(campaignCardPositions, id) && isCanvasPoint(point),
      ),
    ),
  };
  if (
    isCanvasPoint(viewport) &&
    Number.isFinite(viewport.zoom) &&
    viewport.zoom >= 0.2 &&
    viewport.zoom <= 1.6
  ) {
    validated.viewport = { x: viewport.x, y: viewport.y, zoom: viewport.zoom };
  }
  if (
    size &&
    Number.isFinite(size.width) &&
    Number.isFinite(size.height) &&
    size.width > 0 &&
    size.height > 0
  ) {
    validated.size = { width: size.width, height: size.height };
  }
  return validated;
}

export function readWorkspace(): WorkspaceData {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (
      value?.schema === 1 &&
      Array.isArray(value.projects) &&
      value.projects.length &&
      value.projects.every(validProject)
    ) {
      const projects: Project[] = value.projects.map((project: StoredProject) => ({
        ...project,
        canvasLayout: readCanvasLayout(project.id, project.canvasLayout),
        stage: isStage(project.stage) ? project.stage : "brief",
        approvals: isApprovals(project.approvals)
          ? project.approvals
          : seedApprovals(project.id, project.plan.version),
        activity: isActivity(project.activity)
          ? project.activity
          : seedActivity(),
        checklist: readChecklist(project.checklist),
        creative: readCreative(project.creative, project.name),
      }));
      return {
        ...value,
        projects,
        selectedProject: projects.some((project) => project.id === value.selectedProject)
          ? value.selectedProject
          : projects[0].id,
        accountType: value.accountType === "business" ? "business" : "agency",
        displayName:
          typeof value.displayName === "string"
            ? value.displayName
            : "Your workspace",
      };
    }
  } catch {
    /* A missing or incompatible snapshot falls back to the sample project. */
  }
  const sample = initialWorkspace();
  return {
    ...sample,
    projects: sample.projects.map((project) => ({
      ...project,
      canvasLayout: readCanvasLayout(project.id),
    })),
  };
}

/** Deterministic, browser-local stand-in for the future agent endpoint. No network or publishing. */
export function applyDemoRequest(project: Project, text: string): Project {
  const next = structuredClone(project);
  const chat =
    next.chats.find((c) => c.id === next.activeChat) || next.chats[0];
  const plan = next.plan;
  const normalized = text.replace(/[٠-٩]/g, (x) =>
    String("٠١٢٣٤٥٦٧٨٩".indexOf(x)),
  );
  const changes: string[] = [];
  let node = "overview";
  const reel = /reel|ريل/i.test(text);
  if (reel) {
    const remove = /remove|delete|حذف|احذف|شيل|الغ[يى]/i.test(text);
    if (plan.reel === remove) {
      plan.reel = !remove;
      changes.push(remove ? "Product reel removed" : "Product reel added");
      node = remove ? "overview" : "reel";
    }
  }
  const budget = normalized.match(
    /(?:budget|ميزاني[ةه]?|الصرف)(?:\s|\p{L}|[:=])*?([\d,]+)/iu,
  );
  if (budget) {
    const amount = Number(budget[1].replace(/,/g, ""));
    if (amount >= 100 && amount <= 1000000 && amount !== plan.budget) {
      plan.budget = amount;
      changes.push(`Ad budget set to ${money(amount)}`);
      node = "overview";
    }
  }
  const duration = normalized.match(/(\d+)\s*(?:days|يوم|أيام)/i);
  if (duration) {
    const days = Number(duration[1]);
    if (days >= 7 && days <= 90 && days !== plan.days) {
      plan.days = days;
      changes.push(`Schedule changed to ${days} days`);
      node = "schedule";
    }
  }
  let language: OutputLanguage | undefined;
  if (/language|output|لغ[ةه]|المخرجات|اكتب/i.test(text)) {
    if (/egyptian|مصري/i.test(text)) language = "Egyptian Arabic";
    else if (/english|إنجليزي|انجليزي/i.test(text)) language = "English";
    else if (/arabic|عربي|عربية/i.test(text)) language = "Arabic";
    if (language && language !== plan.language) {
      plan.language = language;
      changes.push(`Output language changed to ${language}`);
      node = "copy";
    }
  }
  if (chat.title === "New chat")
    chat.title = reel
      ? "Reel direction"
      : budget
        ? "Budget adjustments"
        : "Campaign updates";
  let response: string;
  if (changes.length) {
    plan.version++;
    plan.changes.push({
      id: uid(),
      text: changes.join(" · "),
      chatId: chat.id,
      chatTitle: chat.title,
      node,
      version: plan.version,
      at: new Date().toISOString(),
    });
    response = `${changes.join(". ")}. The shared plan, campaign map and outputs are updated across all project conversations.`;
    if (reel && plan.reel)
      response += ` The schedule includes the reel; ad spend is ${money(plan.budget)}.`;
  } else if (reel)
    response = plan.reel
      ? "The product reel is already in the shared plan. Open its storyboard from Project outputs."
      : "There is no reel in the current plan. Ask to add one to see it in the workspace.";
  else
    response =
      "Your message is saved to this conversation. This local demo can add or remove a reel, update the budget, change the duration (7–90 days), and switch the output language. Try “Add a product reel” or “Make the campaign 21 days”. A connected agent will handle open-ended requests later.";
  chat.messages.push(
    { id: uid(), role: "user", text },
    {
      id: uid(),
      role: "agent",
      text: response,
      version: plan.version,
      changed: changes.length > 0,
    },
  );
  chat.draft = "";
  return next;
}

/** Phase 1 helpers: all mutations return a new project so views stay in sync. */
export function startSequence(project: Project, chatId: string, text: string): Project {
  const next = structuredClone(project);
  const chat = next.chats.find((c) => c.id === chatId) || next.chats[0];
  chat.messages.push({ id: uid(), role: "user", text });
  chat.draft = "";
  next.stage = "brief";
  next.activity = seedActivity().map((step, index) =>
    index === 0
      ? { ...step, state: "active" as const, startedAt: new Date().toISOString() }
      : step,
  );
  return next;
}

export function applyBeat(
  project: Project,
  chatId: string,
  index: number,
  finalText?: string,
): Project {
  const beat = DEMO_BEATS[index];
  if (!beat) return project;
  const next = structuredClone(project);
  const final = index === DEMO_BEATS.length - 1;
  const now = new Date().toISOString();
  next.activity = DEMO_BEATS.map((_, position) => {
    const step = next.activity[position] ?? {
      id: DEMO_BEATS[position].role,
      role: DEMO_BEATS[position].role,
      label: DEMO_BEATS[position].label,
      state: "pending" as const,
    };
    return {
      ...step,
      state:
        position < index
          ? "done"
          : position === index
            ? final
              ? "done"
              : "active"
            : "pending",
      ...(position <= index && !step.startedAt ? { startedAt: now } : {}),
      ...(position < index || (position === index && final)
        ? { finishedAt: now }
        : {}),
    };
  });
  next.stage = beat.stage;
  for (const [node, status] of Object.entries(beat.nodes ?? {})) {
    const item = next.approvals.find((approval) => approval.node === node);
    if (item) item.status = status;
  }
  const chat = next.chats.find((c) => c.id === chatId) || next.chats[0];
  chat.messages.push({
    id: uid(),
    role: "agent",
    text: final && finalText ? finalText : beat.text,
  });
  chat.draft = "";
  if (final) next.checklist = completeStep(next, "goal").checklist;
  return next;
}

export function completeStep(project: Project, step: string): Project {
  if (project.checklist.completed.includes(step)) return project;
  return {
    ...project,
    checklist: {
      ...project.checklist,
      completed: [...project.checklist.completed, step],
    },
  };
}

export function appendAgent(project: Project, chatId: string, text: string): Project {
  const next = structuredClone(project);
  const chat = next.chats.find((c) => c.id === chatId) || next.chats[0];
  chat.messages.push({ id: uid(), role: "agent", text });
  chat.draft = "";
  return next;
}

export function recordChange(
  project: Project,
  chatId: string,
  node: string,
  text: string,
): Project {
  const next = structuredClone(project);
  next.plan.version++;
  next.plan.approvedVersion = 0;
  next.plan.changes.push({
    id: uid(),
    text,
    chatId,
    chatTitle: next.chats.find((c) => c.id === chatId)?.title || "Campaign planning",
    node,
    version: next.plan.version,
    at: new Date().toISOString(),
  });
  return next;
}

export type ApprovalDecision = "approve" | "reject" | "edit";

export function decideApproval(
  project: Project,
  itemId: string,
  decision: ApprovalDecision,
  text?: string,
): Project {
  let next = structuredClone(project);
  const item = next.approvals.find((approval) => approval.id === itemId);
  if (!item) return next;
  if (decision === "approve") {
    item.status = "approved";
    item.resolvedAt = new Date().toISOString();
    next = completeStep(next, "approve");
  } else if (decision === "reject") {
    item.status = "draft";
    item.resolvedAt = undefined;
    item.description = `${item.description} — needs another pass`;
  } else if (text?.trim()) {
    item.description = text.trim();
  }
  next = recordChange(
    next,
    next.activeChat,
    item.node,
    decision === "approve"
      ? `${item.title} approved`
      : decision === "reject"
        ? `${item.title} sent back for revision`
        : `${item.title} edited`,
  );
  if (next.approvals.every((approval) => approval.status === "approved"))
    next.plan.approvedVersion = next.plan.version;
  return next;
}

export function publishCampaign(project: Project): Project {
  const next = structuredClone(project);
  next.stage = "published";
  next.approvals = next.approvals.map((item) =>
    item.status === "approved" || item.status === "published"
      ? { ...item, status: "published" as ItemStatus }
      : item,
  );
  next.plan.approvedVersion = next.plan.version;
  return next;
}

/** Applies only validated, allow-listed fields returned by the live agent. */
export function applyLiveChanges(
  project: Project,
  changes: LiveChange[],
): Project {
  let next = structuredClone(project);
  const notes: string[] = [];
  for (const change of changes) {
    if (!change || typeof change !== "object") continue;
    switch (change.kind) {
      case "budget": {
        const amount = Number(change.amount);
        if (
          Number.isFinite(amount) &&
          amount >= 100 &&
          amount <= 1000000 &&
          Math.round(amount) !== next.plan.budget
        ) {
          next.plan.budget = Math.round(amount);
          notes.push(`Ad budget set to ${money(next.plan.budget)}`);
        }
        break;
      }
      case "days": {
        const days = Number(change.days);
        if (
          Number.isInteger(days) &&
          days >= 7 &&
          days <= 90 &&
          days !== next.plan.days
        ) {
          next.plan.days = days;
          notes.push(`Schedule changed to ${days} days`);
        }
        break;
      }
      case "language": {
        const languages: OutputLanguage[] = [
          "Egyptian Arabic",
          "Arabic",
          "English",
        ];
        if (
          languages.includes(change.language) &&
          change.language !== next.plan.language
        ) {
          next.plan.language = change.language;
          notes.push(`Output language changed to ${change.language}`);
        }
        break;
      }
      case "reel": {
        if (typeof change.enabled === "boolean" && change.enabled !== next.plan.reel) {
          next.plan.reel = change.enabled;
          notes.push(change.enabled ? "Product reel added" : "Product reel removed");
        }
        break;
      }
      case "copy": {
        const lines = Array.isArray(change.lines)
          ? change.lines
              .filter((line) => typeof line === "string" && line.trim())
              .slice(0, 5)
              .map((line) => line.trim().slice(0, 200))
          : [];
        if (lines.length) {
          next = editCreative(next, "body", lines[0], "live");
          if (lines[1]) next = editCreative(next, "headline", lines[1], "live");
          const item = next.approvals.find((approval) => approval.node === "copy");
          if (item) {
            item.description = lines.join(" · ");
            item.status = "in_review";
          }
          notes.push("Ad copy refreshed");
        }
        break;
      }
      case "visual": {
        if (typeof change.description === "string" && change.description.trim()) {
          const description = change.description.trim().slice(0, 300);
          const style = /night|evening|dark/i.test(description)
            ? IMAGE_STYLES[2]
            : /sunset|warm|golden/i.test(description)
              ? IMAGE_STYLES[1]
              : IMAGE_STYLES[0];
          next = editCreative(next, "image", style, "live");
          const item = next.approvals.find(
            (approval) => approval.node === "visual",
          );
          if (item) {
            item.description = description;
            item.status = "in_review";
          }
          notes.push("Visual direction refreshed");
        }
        break;
      }
    }
  }
  if (notes.length)
    next = recordChange(next, next.activeChat, "overview", notes.join(" · "));
  return next;
}

export function applyLiveResult(
  project: Project,
  chatId: string,
  text: string,
  result: LiveResult,
): Project {
  const next = applyLiveChanges(project, result.changes);
  const chat = next.chats.find((c) => c.id === chatId) || next.chats[0];
  chat.messages.push(
    { id: uid(), role: "user", text },
    {
      id: uid(),
      role: "agent",
      text: result.reply,
      version: next.plan.version,
      changed: result.changes.length > 0,
    },
  );
  chat.draft = "";
  return next;
}
