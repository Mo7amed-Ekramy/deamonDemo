import { lazy, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowUp,
  ArrowUpRight,
  Calendar,
  Check,
  Clapperboard,
  FileText,
  Image,
  Layers,
  MessageSquare,
  Plus,
  Type,
  Workflow,
  Eye,
  X,
  PanelLeftOpen,
  PanelRight,
  ChevronDown,
  Inbox,
  RotateCcw,
  BarChart3,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ThemeToggle, StatusBadge } from "../components/ui";
import { WorkspaceSidebar } from "../components/WorkspaceSidebar";
import { CampaignMapFrame } from "../components/CampaignMapFrame";
import { CampaignPreview } from "../components/CampaignPreview";
import type { PreviewFormat } from "../components/CampaignPreview";
import { ProgressBar } from "../components/ProgressBar";
import { ApprovalsInbox } from "../components/ApprovalsInbox";
import { TryItChecklist } from "../components/TryItChecklist";
import { ResultsDashboard } from "../components/ResultsDashboard";
import { IntakePanel, AssumptionsPanel, DecisionCard, PendingChangeCard, AdLaunchCard } from "../components/FlowPanels";
import { quickActions } from "../components/quickActions";
import type { QuickAction } from "../components/quickActions";
import { useWorkspace } from "../state/WorkspaceProvider";
import { askAgent } from "../data/liveAgent";
import type { LiveResult } from "../data/workspace";
import {
  applyDemoRequest,
  applyLiveResult,
  editCreative,
  regenerateCreative,
  selectCreativeVersion,
  appendAgent,
  createProject,
  projectStatus,
  uid,
  waitingApprovals,
  answerIntake,
  confirmDecision,
  approveAllPosts,
  approveAdLaunch,
  confirmPendingChange,
  cancelPendingChange,
} from "../data/workspace";
import type { OutputLanguage, Project } from "../data/workspace";

type View = "chat" | "map" | "preview" | "approvals" | "results";
const CampaignMap = lazy(() =>
  import("../components/CampaignMap").then((module) => ({
    default: module.CampaignMap,
  })),
);
function NewProjectDialog({
  open, close, onCreate,
}: { open: boolean; close: () => void; onCreate: (project: Project) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  useEffect(() => { if (open) ref.current?.showModal(); else ref.current?.close(); }, [open]);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("name") || "").trim();
    if (!name) { setError("اكتب اسم البراند بس، وباقي الأسئلة في الشات."); return; }
    const project = createProject(name);
    e.currentTarget.reset(); setError(""); onCreate(project); close();
  }
  return (
    <dialog ref={ref} className="project-dialog" lang="ar" dir="rtl" onCancel={close} onClose={close} aria-labelledby="new-project-title">
      <div className="dialog-heading">
        <div><span className="eyebrow">فولدر براند جديد</span><h2 id="new-project-title">اسم البراند إيه؟</h2></div>
        <button className="icon-button" onClick={close} aria-label="إغلاق"><X /></button>
      </div>
      <p>اسم البراند بس دلوقتي. بعدها هسألك في الشات: بتبيع إيه، لمين وفين، الهدف، والسقف الشهري الشامل.</p>
      <form onSubmit={submit} className="project-form">
        <label>اسم البراند<input name="name" placeholder="اسم نشاطك" maxLength={80} required /></label>
        {error && <p role="alert">{error}</p>}
        <button className="dc-primary" type="submit">ابدأ الأسئلة في الشات <ArrowUpRight /></button>
      </form>
    </dialog>
  );
}
function AgentMessage({
  children,
  actions,
  onAction,
}: {
  children: React.ReactNode;
  actions?: QuickAction[];
  onAction?: (action: QuickAction) => void;
}) {
  return (
    <div className="dc-agent">
      <span className="dc-avatar">d.</span>
      <div>
        {children}
        {!!actions?.length && onAction && (
          <div className="dc-quick-actions" aria-label="Quick actions">
            {actions.map((action) => (
              <button key={action.id} onClick={() => onAction(action)}>
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
function ProjectOutputs({
  project,
  chatCount,
  openMap,
  preview,
  source,
  close,
  changeLanguage,
}: {
  project: Project;
  chatCount: number;
  openMap: (node: string) => void;
  preview: (format: PreviewFormat) => void;
  source: (id: string) => void;
  close: () => void;
  changeLanguage: (value: string) => void;
}) {
  const p = project.plan,
    last = p.changes.at(-1);
  function output(
    title: string,
    sub: string,
    Icon: LucideIcon,
    action: () => void,
    changed = false,
  ) {
    return (
      <button
        className={`dc-artifact ${changed ? "dc-changed" : ""}`}
        onClick={action}
      >
        <Icon />
        <strong>
          {title}
          <small>{sub}</small>
        </strong>
        <ArrowUpRight />
      </button>
    );
  }
  return (
    <aside
      id="shared-project-outputs"
      className="dc-artifacts"
      aria-label="Shared project outputs"
    >
      <div className="dc-section-head">
        <h3>Project outputs</h3>
        <div className="outputs-heading-actions">
          <span>v{p.version}</span>
          <button
            className="icon-button"
            onClick={close}
            aria-label="Close project outputs"
          >
            <X />
          </button>
        </div>
      </div>
      <p className="dc-muted">Latest across all {chatCount} chats</p>
      {output(
        "Campaign plan",
        `Shared plan · v${p.version}`,
        FileText,
        () => openMap("overview"),
        last?.node === "overview",
      )}
      {output(
        "Ad copy",
        `3 ${p.language} captions`,
        Type,
        () => openMap("copy"),
        last?.node === "copy",
      )}
      {output("Visual concepts", "Feed & story previews", Image, () =>
        preview("feed"),
      )}
      {p.reel &&
        output(
          "Product reel",
          "15s storyboard · In your plan",
          Clapperboard,
          () => preview("reel"),
          last?.node === "reel",
        )}
      {output(
        "Publishing schedule",
        `${p.days} days${p.reel ? " · Includes reel" : ""}`,
        Calendar,
        () => openMap("schedule"),
        last?.node === "schedule",
      )}
      <label className="outputs-language">
        <span>Output language</span>
        <select
          aria-label="Output language"
          value={p.language}
          onChange={(e) => changeLanguage(e.target.value)}
        >
          <option>Egyptian Arabic</option>
          <option>Arabic</option>
          <option>English</option>
        </select>
      </label>
      <div className="dc-output-context">
        <Layers />
        <span>
          Shared project outputs.
          <br />
          Switch chats; keep your workspace.
        </span>
      </div>
      <div className="dc-note">
        {last ? (
          <>
            <span className="dc-kicker">LATEST CHANGE</span>
            <strong>{last.text}</strong>
            <p>From {last.chatTitle}</p>
            <button
              className="dc-source-link"
              onClick={() => source(last.chatId)}
            >
              Open conversation ↗
            </button>
          </>
        ) : (
          <>
            <strong>Your conversations stay separate.</strong>
            <p>The plan and outputs evolve together across this project.</p>
          </>
        )}
      </div>
    </aside>
  );
}
function OutputsDrawer({
  children,
  close,
}: {
  children: React.ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="outputs-drawer"
      lang="en"
      aria-label="Project outputs"
      onCancel={close}
      onClose={close}
    >
      {children}
    </dialog>
  );
}
export function WorkspacePage() {
  const {
    data,
    update,
    updateProject,
    decide,
    advanceStage,
    completeStep: markChecklistStep,
    publish,
    resetDemo,
    storageError,
  } = useWorkspace();
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const view: View = ["chat", "map", "preview", "approvals", "results"].includes(
    search.get("view") || "",
  )
    ? (search.get("view") as View)
    : "chat";
  const [node, setNode] = useState("");
  const [format, setFormat] = useState<PreviewFormat>("feed");
  const [showCreate, setShowCreate] = useState(false);
  const [outputsOpen, setOutputsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [compactOutputs, setCompactOutputs] = useState(
    () => window.matchMedia("(max-width: 1100px)").matches,
  );
  const [agentMode, setAgentMode] = useState<"auto" | "demo">(() => {
    try {
      return localStorage.getItem("daemon.agent.mode") === "demo"
        ? "demo"
        : "auto";
    } catch {
      return "auto";
    }
  });
  const [liveAgent, setLiveAgent] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [agentError, setAgentError] = useState("");
  const outputsToggle = useRef<HTMLButtonElement>(null);
  const project =
    data.projects.find((p) => p.id === (projectId || data.selectedProject)) ||
    data.projects[0];
  const chat =
    project.chats.find((c) => c.id === project.activeChat) || project.chats[0];
  const last = project.plan.changes.at(-1);
  const messagesRef = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const mobileNavigation = useRef<HTMLDetailsElement>(null);
  const timers = useRef<number[]>([]);
  function clearTimers() {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }
  const setView = (value: View) => {
    if (value !== "chat") setOutputsOpen(false);
    setSearch(value === "chat" ? {} : { view: value });
    if (value === "preview") markChecklistStep(project.id, "see-ad");
  };
  useEffect(() => {
    const media = window.matchMedia("(max-width: 1100px)");
    const change = () => setCompactOutputs(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (agentMode === "demo" || import.meta.env.VITE_LIVE_AGENT === "0") {
      setLiveAgent(false);
      return;
    }
    let cancelled = false;
    const check = () =>
      fetch("/api/health")
        .then((response) => (response.ok ? response.json() : null))
        .then((status: { live?: boolean } | null) => {
          if (!cancelled) setLiveAgent(Boolean(status?.live));
        })
        .catch(() => {
          if (!cancelled) setLiveAgent(false);
        });
    check();
    const timer = window.setInterval(check, 10000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [agentMode]);
  const closeOutputs = () => {
    setOutputsOpen(false);
    requestAnimationFrame(() => outputsToggle.current?.focus());
  };
  useEffect(() => {
    if (projectId && !data.projects.some((p) => p.id === projectId))
      navigate("/app", { replace: true });
  }, [projectId, data.projects, navigate]);
  useEffect(() => {
    clearTimers();
    setNode("");
    setFormat("feed");
    setOutputsOpen(false);
  }, [project.id]);
  useEffect(() => clearTimers, []);
  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.id, chat.messages.length]);
  function chooseProject(id: string) {
    if (mobileNavigation.current) mobileNavigation.current.open = false;
    update((d) => ({ ...d, selectedProject: id }));
    navigate(`/app/projects/${id}`);
  }
  function chooseChat(id: string, targetId = project.id) {
    if (mobileNavigation.current) mobileNavigation.current.open = false;
    updateProject(targetId, (p) => ({ ...p, activeChat: id }));
    if (targetId === project.id) setView("chat");
    else chooseProject(targetId);
  }
  function newChat(target = project) {
    if (mobileNavigation.current) mobileNavigation.current.open = false;
    const empty = target.chats.find(
      (c) =>
        !c.seed && !c.messages.length && !c.draft && c.title === "New chat",
    );
    const id = empty?.id || uid();
    updateProject(target.id, (p) => ({
      ...p,
      activeChat: id,
      chats: empty
        ? p.chats
        : [...p.chats, { id, title: "New chat", messages: [], draft: "" }],
    }));
    if (target.id === project.id) setView("chat");
    else chooseProject(target.id);
    requestAnimationFrame(() => textarea.current?.focus());
  }
  async function send(text: string) {
    const value = text.trim().slice(0, 2000);
    if (!value) return;
    markChecklistStep(project.id, "goal");
    if (!liveAgent || project.flow.intake.step < 4) {
      updateProject(project.id, (p) => applyDemoRequest(p, value));
      return;
    }
    setThinking(true);
    setAgentError("");
    try {
      const history = chat.messages
        .slice(-8)
        .map((message) => ({ role: message.role, text: message.text }));
      const result = await askAgent(project, value, history);
      updateProject(project.id, (p) => applyLiveResult(p, chat.id, value, result));
    } catch (error) {
      setLiveAgent(false);
      // Never show a raw provider error in the demo UI.
      const rawMessage =
        error instanceof Error ? error.message : "Live agent unavailable";
      setAgentError(
        /429|rate.?limit/i.test(rawMessage)
          ? "Live agent is busy right now (free-model rate limit)"
          : rawMessage.length > 120 || rawMessage.includes("{")
            ? "Live agent is unavailable right now"
            : rawMessage,
      );
      updateProject(project.id, (p) => applyDemoRequest(p, value));
    } finally {
      setThinking(false);
    }
  }
  function handleQuickAction(action: QuickAction) {
    if (action.id === "tone") { send(action.message); return; }
    updateProject(project.id, (p) => appendAgent(p, chat.id,
      "تمام. أي تغيير هيتعرض عليك قبل ما يطبق، والموافقات المتأثرة هترجع للمراجعة."));
  }
  function approveAll() {
    updateProject(project.id, (p) => approveAllPosts(p));
  }
  function resetWorkspace() {
    clearTimers();
    resetDemo();
    setNode("");
    setView("chat");
  }
  function discuss(text: string) {
    updateProject(project.id, (p) => ({
      ...p,
      chats: p.chats.map((c) => (c.id === chat.id ? { ...c, draft: text } : c)),
    }));
    setView("chat");
    requestAnimationFrame(() => textarea.current?.focus());
  }
  function preview(f: PreviewFormat) {
    setFormat(f);
    setView("preview");
  }
  function openMap(id: string) {
    setNode(id);
    setView("map");
  }
  const projectSelect = (
    <label className="project-picker">
      <span className="sr-only">Select project</span>
      <select
        value={project.id}
        onChange={(e) => chooseProject(e.target.value)}
      >
        {data.projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </label>
  );
  const status = projectStatus(project);
  const approvalCount = waitingApprovals(project).length;
  return (
    <div
      id="daemon-concept"
      dir="ltr"
      lang="en"
      className={`local-workspace ${view === "chat" ? "chat-focused" : view === "map" ? "canvas-focused" : ""} ${sidebarOpen ? "" : "sidebar-collapsed"}`}
    >
      <a className="skip-link" href="#main-content">
        Skip to workspace
      </a>
      <div className="dc-app">
        <WorkspaceSidebar
          project={project}
          view={view}
          chatId={chat.id}
          newProject={() => setShowCreate(true)}
          newChat={newChat}
          selectChat={chooseChat}
          collapse={() => setSidebarOpen(false)}
        />
        <main id="main-content" className="dc-main">
          <header className="dc-header">
            {!sidebarOpen && (
              <button
                className="sidebar-toggle"
                onClick={() => setSidebarOpen((value) => !value)}
                aria-label="Show project sidebar"
                aria-controls="workspace-sidebar"
                aria-expanded={sidebarOpen}
              >
                <PanelLeftOpen />
              </button>
            )}
            <div>
              {view === "chat" ? (
                <>
                  <span className="chat-project-name">{project.name}</span>
                  <h1 className="chat-page-title">{chat.title}</h1>
                  <small className="sr-only">
                    Shared plan v{project.plan.version}
                  </small>
                </>
              ) : (
                <>
                  <span className="dc-muted">Project / </span>
                  <strong>{project.name}</strong>
                  <small>
                    {project.campaign} · Shared plan v{project.plan.version}
                  </small>
                </>
              )}
            </div>
            <div className="workspace-header-actions">
              {data.accountType === "agency" && data.projects.length > 1 && (
                <label className="dc-client-switcher">
                  <span className="sr-only">Switch client</span>
                  <select
                    aria-label="Switch client"
                    value={project.id}
                    onChange={(event) => chooseProject(event.target.value)}
                  >
                    {data.projects.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {view !== "chat" && (
                <label>
                  <span className="sr-only">Output language</span>
                  <select
                    aria-label="Output language"
                    value={project.plan.language}
                    onChange={(e) =>
                      send(`Change the output language to ${e.target.value}.`)
                    }
                  >
                    <option>Egyptian Arabic</option>
                    <option>Arabic</option>
                    <option>English</option>
                  </select>
                </label>
              )}
              <button
                className={`dc-agent-mode ${liveAgent ? "is-live" : ""}`}
                title="Switch between the live AI agent and the scripted demo"
                aria-label={
                  liveAgent ? "Switch to demo agent" : "Switch to live AI agent"
                }
                onClick={() => {
                  const next = agentMode === "demo" ? "auto" : "demo";
                  try {
                    localStorage.setItem("daemon.agent.mode", next);
                  } catch {
                    /* The toggle still works for this session. */
                  }
                  setAgentMode(next);
                }}
              >
                {liveAgent ? "LIVE AI" : "DEMO DATA"}
              </button>
              <button
                className="dc-reset"
                onClick={resetWorkspace}
                aria-label="Reset demo"
                title="Reset demo"
              >
                <RotateCcw size={15} />
              </button>
              <ThemeToggle />
              <Link to="/" aria-label="Back to home">
                Home <ArrowUpRight />
              </Link>
            </div>
          </header>
          <ProgressBar stage={project.stage} />
          <div className="dc-toolbar">
            <nav aria-label="Campaign views">
              {(
                [
                  { key: "chat", label: "الشات", Icon: MessageSquare, count: 0 },
                  { key: "map", label: "خريطة الحملة", Icon: Workflow, count: 0 },
                  { key: "preview", label: "معاينة البوست", Icon: Eye, count: 0 },
                  {
                    key: "approvals",
                    label: "الموافقات",
                    Icon: Inbox,
                    count: approvalCount,
                  },
                  {
                    key: "results",
                    label: "التقدم والتقرير",
                    Icon: BarChart3,
                    count: 0,
                  },
                ] as const
              ).map(({ key, label, Icon, count }) => (
                <button
                  key={key}
                  
                  aria-pressed={view === key}
                  onClick={() => {
                    if (key === "map") setNode("");
                    setView(key);
                  }}
                >
                  <Icon />
                  {label}
                  {count > 0 && <span className="dc-tab-count">{count}</span>}
                </button>
              ))}
            </nav>
            {view === "chat" ? (
              <button
                ref={outputsToggle}
                className="outputs-toggle"
                aria-expanded={outputsOpen}
                aria-controls={
                  outputsOpen ? "shared-project-outputs" : undefined
                }
                onClick={() => setOutputsOpen((value) => !value)}
              >
                <PanelRight />
                <span>Outputs</span>
                <span className="output-count">
                  {project.plan.reel ? 5 : 4}
                </span>
              </button>
            ) : (
              <StatusBadge status={status} />
            )}
          </div>
          <details className="workspace-mobile-controls" ref={mobileNavigation}>
            <summary>
              Projects & conversations <ChevronDown />
            </summary>
            <div className="mobile-control-grid">
              {projectSelect}
              <button
                className="dc-secondary"
                onClick={() => setShowCreate(true)}
              >
                <Plus />
                Project
              </button>
              <select
                aria-label="Select conversation"
                value={chat.id}
                onChange={(e) => chooseChat(e.target.value)}
              >
                {project.chats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <button className="dc-secondary" onClick={() => newChat()}>
                <Plus />
                Chat
              </button>
            </div>
          </details>
          {view !== "chat" && (
            <div
              className={`dc-shared-strip ${last ? "dc-has-change" : ""}`}
              aria-live="polite"
            >
              <span>
                <Layers />
                <span>
                  {last
                    ? `v${project.plan.version} · ${last.text} · from ${last.chatTitle}`
                    : "Shared plan v1 · Connected to every project chat"}
                </span>
              </span>
              <button onClick={() => openMap(last?.node || "overview")}>
                View plan ↗
              </button>
            </div>
          )}
          {storageError && (
            <p className="storage-error" role="alert">
              Browser storage is unavailable. Keep this tab open; changes
              currently stay in memory.
            </p>
          )}
          {view === "chat" && (
            <section
              className={`dc-screen chat-screen ${outputsOpen && !compactOutputs ? "outputs-visible" : ""}`}
              aria-label="Project conversation"
            >
              <div className="dc-conversation">
                <TryItChecklist
                  project={project}
                  onOpen={(target) => setView(target)}
                  onDismiss={() => {}}
                />
                {project.activity.some((step) => step.state !== "pending") && (
                  <p className="dc-muted" dir="rtl" lang="ar">بنجهز خطتك…</p>
                )}
                <div
                  className="dc-messages"
                  ref={messagesRef}
                  aria-live="polite"
                >
                  <AgentMessage>
                    <div dir="rtl" lang="ar">
                      <h2>{project.flow.sample ? "ده مثال تجريبي مكتوب مسبقًا" : `أهلًا بيك في فولدر ${project.name}`}</h2>
                      <p>أنا الموديل الأساسي اللي هتكلمه. هنمشي خطوة خطوة: أسئلة، افتراضات بشارات مصدر، بطاقة قرار قبل أي دفع، موافقة على البوستات، وبعدين موافقة إطلاق إعلانات لوحدها. دي محاكاة: مفيش حساب مربوط ومفيش نشر أو صرف حقيقي.</p>
                      {project.flow.intake.step >= 4 && !project.flow.decisionConfirmed && (
                        <button className="dc-primary" onClick={() => updateProject(project.id, (p) => confirmDecision(p))}>
                          ابدأ تجهيز البوستات بعد بطاقة القرار
                        </button>
                      )}
                    </div>
                  </AgentMessage>
                  <IntakePanel project={project} onAnswer={(a, skipped) => updateProject(project.id, (p) => answerIntake(p, a, skipped))} />
                  <AssumptionsPanel project={project} onEdit={(id, value) => updateProject(project.id, (p) => ({ ...p, flow: { ...p.flow, assumptions: p.flow.assumptions.map((a) => a.id === id ? { ...a, value, badge: "from-you" as const, detail: "عدّلتها انت" } : a) } }))} />
                  <DecisionCard project={project} onConfirm={() => updateProject(project.id, (p) => confirmDecision(p))} />
                  <PendingChangeCard project={project}
                    onConfirm={() => updateProject(project.id, (p) => confirmPendingChange(p))}
                    onCancel={() => updateProject(project.id, (p) => cancelPendingChange(p))} />
                  <AdLaunchCard project={project} onApprove={() => updateProject(project.id, (p) => approveAdLaunch(p))} />
                  {chat.messages.map((m) =>
                    m.role === "user" ? (
                      <div className="dc-user" dir="auto" key={m.id}>
                        {m.text}
                      </div>
                    ) : (
                      <AgentMessage
                        key={m.id}
                        actions={quickActions(project.plan.language, m.text)}
                        onAction={handleQuickAction}
                      >
                        <p dir="auto">{m.text}</p>
                        {m.changed && (
                          <button
                            className="dc-change-link"
                            onClick={() => openMap("overview")}
                          >
                            <Check />
                            Plan updated to v{m.version} · View current plan ↗
                          </button>
                        )}
                      </AgentMessage>
                    ),
                  )}
                </div>
                {project.flow.intake.step >= 4 && (
                  <div className="dc-suggestions" aria-label="اقتراحات" dir="rtl" lang="ar">
                    <button onClick={() => send("عايز أضيف ريل للخطة")}>الريل شغل إضافي؟</button>
                    <button onClick={() => send(`خلي الميزانية ${(project.plan.budget || 5000) + 1000}`)}>
                      اقترح تغيير السقف
                    </button>
                    <button onClick={() => setView("approvals")}>روح للموافقات</button>
                  </div>
                )}
                <form
                  className="dc-composer"
                  onSubmit={(e) => {
                    e.preventDefault();
                    send(chat.draft);
                  }}
                >
                  <label className="sr-only" htmlFor="project-message">
                    Message the agent about this project
                  </label>
                  <textarea
                    id="project-message"
                    ref={textarea}
                    rows={2}
                    maxLength={2000}
                    value={chat.draft}
                    onChange={(e) => {
                      const draft = e.target.value;
                      updateProject(project.id, (p) => ({
                        ...p,
                        chats: p.chats.map((c) =>
                          c.id === chat.id ? { ...c, draft } : c,
                        ),
                      }));
                    }}
                    placeholder="اكتب رسالتك هنا…"
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        !e.shiftKey &&
                        !e.nativeEvent.isComposing
                      ) {
                        e.preventDefault();
                        send(chat.draft);
                      }
                    }}
                  />
                  <div>
                    <span>
                      {thinking
                        ? "Agent is thinking…"
                        : liveAgent
                          ? `Live agent · ${project.plan.language}`
                          : `محاكاة تجريبية · ${project.plan.language}`}
                    </span>
                    {agentError && (
                      <span role="alert" className="dc-agent-error">
                        {agentError} · using demo agent
                      </span>
                    )}
                    <button
                      type="submit"
                      className="dc-send"
                      disabled={!chat.draft.trim()}
                      aria-label="Send message"
                    >
                      <ArrowUp />
                    </button>
                  </div>
                </form>
              </div>
              {outputsOpen && !compactOutputs && (
                <ProjectOutputs
                  project={project}
                  chatCount={project.chats.length}
                  openMap={openMap}
                  preview={preview}
                  source={chooseChat}
                  close={closeOutputs}
                  changeLanguage={(value) =>
                    send(`Change the output language to ${value}.`)
                  }
                />
              )}
            </section>
          )}
          {view === "map" && (
            <CampaignMapFrame reel={project.plan.reel}>
              <CampaignMap
                key={project.id}
                project={project}
                node={node}
                setNode={setNode}
                preview={preview}
                discuss={discuss}
                source={chooseChat}
                approve={approveAll}
                decide={(itemId, decision, text) =>
                  decide(project.id, itemId, decision, text)
                }
              />
            </CampaignMapFrame>
          )}
          {view === "approvals" && (
            <ApprovalsInbox
              project={project}
              onDecide={(itemId, decision, text) =>
                decide(project.id, itemId, decision, text)
              }
              onOpenNode={openMap}
              onPublish={() => publish(project.id)}
              onOpenResults={() => setView("results")}
              onApproveAll={approveAll}
              onApproveAdLaunch={() => updateProject(project.id, (p) => approveAdLaunch(p))}
            />
          )}
          {view === "results" && <ResultsDashboard project={project} />}
          {view === "preview" && (
            <CampaignPreview
              project={project}
              format={format}
              setFormat={setFormat}
              discuss={discuss}
              openMap={() => openMap("overview")}
              onEdit={(artifact, value) =>
                updateProject(project.id, (p) =>
                  editCreative(p, artifact, value),
                )
              }
              onRegenerate={(artifact) => {
                updateProject(project.id, (p) =>
                  regenerateCreative(p, artifact),
                );
                updateProject(project.id, (p) =>
                  appendAgent(
                    p,
                    chat.id,
                    `I generated another version of the ${artifact}. Open Compare versions to choose one.`,
                  ),
                );
              }}
              onSelectVersion={(artifact, id) =>
                updateProject(project.id, (p) =>
                  selectCreativeVersion(p, artifact, id),
                )
              }
            />
          )}
          {view !== "chat" && (
            <footer className="dc-footer">
              <span>محاكاة محلية · مفيش حساب مربوط ومفيش نشر أو صرف حقيقي</span>
              <span>
                خطة v{project.plan.version} · 3 بوستات فيسبوك وإنستجرام
              </span>
            </footer>
          )}
        </main>
      </div>
      {view === "chat" && outputsOpen && compactOutputs && (
        <OutputsDrawer close={closeOutputs}>
          <ProjectOutputs
            project={project}
            chatCount={project.chats.length}
            openMap={openMap}
            preview={preview}
            source={(id) => {
              chooseChat(id);
              closeOutputs();
            }}
            close={closeOutputs}
            changeLanguage={(value) =>
              send(`Change the output language to ${value}.`)
            }
          />
        </OutputsDrawer>
      )}
      <NewProjectDialog
        open={showCreate}
        close={() => setShowCreate(false)}
        onCreate={(p) => {
          update((d) => ({
            ...d,
            selectedProject: p.id,
            projects: [...d.projects, p],
          }));
          navigate(`/app/projects/${p.id}`);
        }}
      />
    </div>
  );
}
