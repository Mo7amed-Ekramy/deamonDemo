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
import { TeamActivity } from "../components/TeamActivity";
import { ResultsDashboard } from "../components/ResultsDashboard";
import { quickActions } from "../components/quickActions";
import type { QuickAction } from "../components/quickActions";
import { useWorkspace } from "../state/WorkspaceProvider";
import { askAgent } from "../data/liveAgent";
import type { LiveResult } from "../data/workspace";
import {
  applyDemoRequest,
  applyLiveChanges,
  applyLiveResult,
  editCreative,
  regenerateCreative,
  selectCreativeVersion,
  appendAgent,
  applyBeat,
  createProject,
  isKickoff,
  projectStatus,
  recordChange,
  startSequence,
  uid,
  waitingApprovals,
  DEMO_BEATS,
} from "../data/workspace";
import type { OutputLanguage, Project } from "../data/workspace";

type View = "chat" | "map" | "preview" | "approvals" | "results";
const CampaignMap = lazy(() =>
  import("../components/CampaignMap").then((module) => ({
    default: module.CampaignMap,
  })),
);
function NewProjectDialog({
  open,
  close,
  onCreate,
}: {
  open: boolean;
  close: () => void;
  onCreate: (project: Project) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const name = String(fields.get("name")).trim(),
      brief = String(fields.get("brief")).trim();
    if (!name || !brief) {
      setError("Enter a project name and a short brief.");
      return;
    }
    const project = createProject(
      name,
      brief,
      fields.get("language") as OutputLanguage,
      String(fields.get("market")).trim() || "Egypt",
    );
    e.currentTarget.reset();
    setError("");
    onCreate(project);
    close();
  }
  return (
    <dialog
      ref={ref}
      className="project-dialog"
      lang="en"
      onCancel={close}
      onClose={close}
      aria-labelledby="new-project-title"
    >
      <div className="dialog-heading">
        <div>
          <span className="eyebrow">MAKE ROOM FOR YOUR NEXT IDEA</span>
          <h2 id="new-project-title">Create a project.</h2>
        </div>
        <button
          className="icon-button"
          onClick={close}
          aria-label="Close new project"
        >
          <X />
        </button>
      </div>
      <p>A separate workspace with its own chats, plan and campaign outputs.</p>
      <form onSubmit={submit} className="project-form">
        <label>
          Project / business name
          <input
            name="name"
            placeholder="Your business or client"
            maxLength={80}
            required
          />
        </label>
        <label>
          What are we working on?
          <textarea
            name="brief"
            placeholder="Your product, campaign goal and audience…"
            maxLength={1200}
            rows={3}
            required
          />
        </label>
        <div className="form-two-cols">
          <label>
            Market
            <input
              name="market"
              defaultValue="Cairo, Egypt"
              maxLength={80}
              required
            />
          </label>
          <label>
            Output language
            <select name="language" defaultValue="Egyptian Arabic">
              <option>Egyptian Arabic</option>
              <option>Arabic</option>
              <option>English</option>
            </select>
          </label>
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="dc-primary" type="submit">
          Create project <ArrowUpRight />
        </button>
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
    const kickoff = project.stage === "brief" && isKickoff(value);
    if (!liveAgent) {
      if (kickoff) runSequence(value);
      else updateProject(project.id, (p) => applyDemoRequest(p, value));
      return;
    }
    setThinking(true);
    setAgentError("");
    try {
      const history = chat.messages
        .slice(-8)
        .map((message) => ({ role: message.role, text: message.text }));
      const result = await askAgent(project, value, history);
      if (kickoff) runSequence(value, result);
      else updateProject(project.id, (p) => applyLiveResult(p, chat.id, value, result));
    } catch (error) {
      setLiveAgent(false);
      setAgentError(
        error instanceof Error ? error.message : "Live agent unavailable",
      );
      if (kickoff) runSequence(value);
      else updateProject(project.id, (p) => applyDemoRequest(p, value));
    } finally {
      setThinking(false);
    }
  }
  function runSequence(text: string, result?: LiveResult) {
    const projectId = project.id;
    const chatId = chat.id;
    clearTimers();
    updateProject(projectId, (p) => startSequence(p, chatId, text));
    DEMO_BEATS.forEach((_, index) => {
      const final = index === DEMO_BEATS.length - 1;
      timers.current.push(
        window.setTimeout(() => {
          updateProject(projectId, (p) =>
            applyBeat(p, chatId, index, final ? result?.reply : undefined),
          );
          if (final && result?.changes.length)
            updateProject(projectId, (p) => applyLiveChanges(p, result.changes));
        }, (index + 1) * 2000),
      );
    });
  }
  function handleQuickAction(action: QuickAction) {
    const projectId = project.id;
    const chatId = chat.id;
    if (action.id === "continue") {
      const order = [
        "brief",
        "strategy",
        "content",
        "visuals",
        "approval",
        "published",
      ] as const;
      const next = order[Math.min(order.indexOf(project.stage) + 1, order.length - 2)];
      if (next !== project.stage) advanceStage(projectId, next);
      updateProject(projectId, (p) =>
        appendAgent(p, chatId, "On it — continuing with the current direction."),
      );
      markChecklistStep(projectId, "goal");
    } else if (action.id === "shorter") {
      const shortCopy = "A little pause. A little autumn.";
      const copy = project.approvals.find((item) => item.node === "copy");
      updateProject(projectId, (p) => editCreative(p, "headline", shortCopy));
      if (copy) decide(projectId, copy.id, "edit", shortCopy);
      else
        updateProject(projectId, (p) =>
          recordChange(p, chatId, "copy", "Ad copy shortened"),
        );
      updateProject(projectId, (p) =>
        appendAgent(
          p,
          chatId,
          `Tighter version: “${shortCopy}”. The copy in the map and preview is updated.`,
        ),
      );
    } else if (action.id === "tone") {
      send(action.message);
    } else {
      updateProject(projectId, (p) => regenerateCreative(p, "image"));
      updateProject(projectId, (p) =>
        recordChange(p, chatId, "visual", "Visual concept refreshed"),
      );
      updateProject(projectId, (p) =>
        appendAgent(
          p,
          chatId,
          "New visual direction prepared. Open the ad preview to see it.",
        ),
      );
    }
  }
  function approveAll() {
    const waiting = waitingApprovals(project);
    waiting.forEach((item) => decide(project.id, item.id, "approve"));
    if (!waiting.length && project.approvals.some((item) => item.status === "approved"))
      markChecklistStep(project.id, "approve");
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
                  { key: "chat", label: "Chat", Icon: MessageSquare, count: 0 },
                  { key: "map", label: "Campaign map", Icon: Workflow, count: 0 },
                  { key: "preview", label: "Ad preview", Icon: Eye, count: 0 },
                  {
                    key: "approvals",
                    label: "Approvals",
                    Icon: Inbox,
                    count: approvalCount,
                  },
                  {
                    key: "results",
                    label: "Results",
                    Icon: BarChart3,
                    count: 0,
                  },
                ] as const
              ).map(({ key, label, Icon, count }) => (
                <button
                  key={key}
                  disabled={key === "results" && project.stage !== "published"}
                  title={
                    key === "results" && project.stage !== "published"
                      ? "Unlocks after publishing"
                      : undefined
                  }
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
                  <TeamActivity steps={project.activity} />
                )}
                <div
                  className="dc-messages"
                  ref={messagesRef}
                  aria-live="polite"
                >
                  {chat.seed === "planning" && (
                    <>
                      <div className="dc-user">
                        We’re launching our autumn drinks in Cairo. Build a
                        two-week Instagram campaign, with Egyptian Arabic
                        captions.
                      </div>
                      <AgentMessage
                        actions={quickActions(
                          project.plan.language,
                          "captions and visual concepts are ready for review",
                        )}
                        onAction={handleQuickAction}
                      >
                        <p>
                          I’ve put together a warm, local direction for the
                          autumn launch. The plan, captions and visual concepts
                          are ready for you to review.
                        </p>
                        <button
                          className="chat-plan-attachment"
                          onClick={() => openMap("overview")}
                        >
                          <FileText />
                          <span>
                            <strong>Autumn campaign plan</strong>
                            <small>Open the current shared plan</small>
                          </span>
                          <ArrowUpRight />
                        </button>
                      </AgentMessage>
                    </>
                  )}
                  {chat.seed === "creative" && (
                    <>
                      <div className="dc-user">
                        Let’s review the creative direction for this project.
                      </div>
                      <AgentMessage
                        actions={quickActions(
                          project.plan.language,
                          "visual creative direction",
                        )}
                        onAction={handleQuickAction}
                      >
                        <p>
                          Let’s refine {project.name}’s creative direction. What
                          would you like to change?
                        </p>
                      </AgentMessage>
                    </>
                  )}
                  {!chat.seed && !chat.messages.length && (
                    <AgentMessage
                      actions={quickActions(project.plan.language, "campaign plan")}
                      onAction={handleQuickAction}
                    >
                      <h2>What shall we work on next?</h2>
                      <p>
                        Continue working on {project.name}’s campaign. Your plan
                        and previous work are already connected.
                      </p>
                      {chat.title === "Campaign planning" && (
                        <details className="chat-brief">
                          <summary>Project brief</summary>
                          <p>{project.brief}</p>
                        </details>
                      )}
                    </AgentMessage>
                  )}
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
                {!chat.seed && !chat.messages.length && (
                  <div
                    className="dc-suggestions"
                    aria-label="Example campaign changes"
                  >
                    <button
                      onClick={() =>
                        send(
                          project.plan.reel
                            ? "Remove the product reel from the plan."
                            : "Add a 15-second product reel to our plan.",
                        )
                      }
                    >
                      {project.plan.reel
                        ? "− Remove product reel"
                        : "+ Add a product reel"}
                    </button>
                    <button
                      onClick={() =>
                        send(
                          `Set the ad budget to EGP ${project.plan.budget === 4000 ? "3,000" : "4,000"}.`,
                        )
                      }
                    >
                      Set budget to{" "}
                      {project.plan.budget === 4000 ? "EGP 3,000" : "EGP 4,000"}
                    </button>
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
                    placeholder={`Continue working on ${project.name}’s plan…`}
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
                          : `Demo agent · ${project.plan.language}`}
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
              <span>Local demo · No accounts connected or ads published</span>
              <span>
                Shared plan v{project.plan.version} · 3 posts
                {project.plan.reel ? " + 1 reel" : ""}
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
