import { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  Background,
  BackgroundVariant,
  Handle,
  MarkerType,
  Panel,
  Position,
  ReactFlow,
  useNodesState,
  useReactFlow,
  useViewport,
} from "@xyflow/react";
import type {
  Edge,
  Node,
  NodeProps,
  ReactFlowInstance,
  Viewport,
} from "@xyflow/react";
import {
  ArrowUpRight,
  Calendar,
  Clapperboard,
  Compass,
  Grip,
  LayoutGrid,
  Maximize2,
  Minus,
  Plus,
  Sparkles,
  Type,
} from "lucide-react";
import { campaignCardPositions, projectStatus } from "../data/workspace";
import type { CanvasLayout, ItemStatus, Project } from "../data/workspace";
import { useWorkspace } from "../state/WorkspaceProvider";
import { StatusBadge } from "./ui";
import "@xyflow/react/dist/style.css";

type CardKind =
  "project" | "strategy" | "copy" | "visual" | "reel" | "schedule" | "learning";
type CardData = {
  kind: CardKind;
  title: string;
  subtitle: string;
  eyebrow: string;
  status: ItemStatus;
  /** Brand initial shown on the design card sample (never initials soup). */
  sample?: string;
  changed: boolean;
  active: boolean;
  open: (id: string) => void;
};
type CampaignNode = Node<CardData, "campaign">;
const narrowCanvas = "(max-width: 700px)";
const handlePositions = [Position.Left, Position.Right, Position.Top, Position.Bottom];
const icons = {
  project: Sparkles,
  strategy: Compass,
  copy: Type,
  visual: LayoutGrid,
  reel: Clapperboard,
  schedule: Calendar,
  learning: Sparkles,
};
function CampaignCard({
  id,
  data,
  spatial = false,
}: {
  id: string;
  data: CardData;
  spatial?: boolean;
}) {
  const Icon = icons[data.kind];
  return (
    <div
      className={`canvas-card canvas-card-${data.kind} ${data.active ? "is-active" : ""} ${data.changed ? "is-updated" : ""}`}
    >
      {spatial &&
        handlePositions.map((position) => (
          <span key={position}>
            <Handle
              id={`in-${position}`}
              type="target"
              position={position}
              isConnectable={false}
            />
            <Handle
              id={`out-${position}`}
              type="source"
              position={position}
              isConnectable={false}
            />
          </span>
        ))}
      <div
        className={spatial ? "canvas-card-heading canvas-card-handle" : "canvas-card-heading"}
      >
        <span className="canvas-card-icon">
          <Icon size={17} />
        </span>
        <span className="canvas-card-eyebrow">{data.eyebrow}</span>
        {spatial && (
          <Grip className="canvas-grip" size={14} aria-label="Drag card" />
        )}
      </div>
      <button
        className="canvas-card-content nodrag"
        onClick={() => data.open(id)}
        aria-pressed={data.active}
      >
        {data.kind === "visual" && (
          <div className="canvas-visual-sample">
            <span>FACEBOOK + INSTAGRAM</span>
            <em>{data.sample ?? "•"}</em>
            <span>POST DESIGN</span>
          </div>
        )}
        <strong>{data.title}</strong>
        <span className="canvas-card-subtitle">{data.subtitle}</span>
        <span className="canvas-card-bottom">
          <StatusBadge status={data.status} />
          <ArrowUpRight size={14} aria-hidden="true" />
        </span>
      </button>
    </div>
  );
}
const Card = memo(function Card({ id, data }: NodeProps<CampaignNode>) {
  return <CampaignCard id={id} data={data} spatial />;
});
const nodeTypes = { campaign: Card };

function CanvasControls({ arrange }: { arrange: () => void }) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const { zoom } = useViewport();
  const duration = () =>
    matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 250;
  return (
    <Panel position="bottom-center" className="campaign-canvas-controls">
      <button
        aria-label="Zoom out"
        onClick={() => void zoomOut({ duration: duration() })}
        title="Zoom out"
      >
        <Minus />
      </button>
      <span className="canvas-zoom" aria-live="polite">
        {Math.round(zoom * 100)}%
      </span>
      <button
        aria-label="Zoom in"
        onClick={() => void zoomIn({ duration: duration() })}
        title="Zoom in"
      >
        <Plus />
      </button>
      <span className="canvas-control-divider" />
      <button
        aria-label="Fit all campaign cards"
        onClick={() =>
          void fitView({ padding: 0.18, maxZoom: 1, duration: duration() })
        }
        title="Fit all cards"
      >
        <Maximize2 />
      </button>
      <button
        aria-label="Arrange campaign cards"
        onClick={arrange}
        title="Arrange cards"
      >
        <LayoutGrid />
      </button>
    </Panel>
  );
}

export function CampaignCanvas({
  project,
  selected,
  onSelect,
}: {
  project: Project;
  selected: string;
  onSelect: (id: string) => void;
}) {
  const { id, name, campaign, plan } = project;
  const { positions } = project.canvasLayout;
  const { approvals, stage } = project;
  const statusFor = (node: string): ItemStatus => {
    if (node === "learning")
      return stage === "published" ? "published" : "draft";
    const direct = approvals.find((item) => item.node === node);
    if (direct) return direct.status;
    if (node === "overview") return projectStatus(project);
    // Per-post approval items carry no copy/visual/schedule node; roll
    // their states up so the cards still tell the truth.
    if (!approvals.length) return projectStatus(project);
    if (approvals.some((item) => item.status === "in_review"))
      return "in_review";
    if (
      approvals.every(
        (item) => item.status === "approved" || item.status === "published",
      )
    )
      return stage === "published" ? "published" : "approved";
    return "draft";
  };
  const brandInitial =
    name.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? "•";
  const [narrow, setNarrow] = useState(() => matchMedia(narrowCanvas).matches);
  useEffect(() => {
    const media = matchMedia(narrowCanvas);
    const sync = () => setNarrow(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  const latest = plan.changes.at(-1);
  const plannedNodes = useMemo((): CampaignNode[] => {
    const definitions: {
      id: string;
      kind: CardKind;
      title: string;
      subtitle: string;
      eyebrow: string;
      status: ItemStatus;
      sample?: string;
    }[] = [
      {
        id: "overview",
        kind: "project",
        title: name,
        subtitle: campaign,
        eyebrow: "YOUR BRAND",
        status: statusFor("overview"),
      },
      {
        id: "strategy",
        kind: "strategy",
        title: "Plan & direction",
        subtitle: "Intake answers, assumptions & decision card",
        eyebrow: "INTAKE & DECISION",
        status: statusFor("strategy"),
      },
      {
        id: "copy",
        kind: "copy",
        title: "Post copy",
        subtitle: `${plan.language} · Facebook + Instagram`,
        eyebrow: "YOUR POSTS",
        status: statusFor("copy"),
      },
      {
        id: "visual",
        kind: "visual",
        title: "Post design",
        subtitle: "Facebook + Instagram",
        eyebrow: "YOUR POSTS",
        status: statusFor("visual"),
        sample: brandInitial,
      },
      ...(plan.reel
        ? [
            {
              id: "reel",
              kind: "reel" as const,
              title: "Reel — extra work",
              subtitle: "Priced & approved first",
              eyebrow: "EXTRA WORK",
              status: statusFor("reel"),
            },
          ]
        : []),
      {
        id: "schedule",
        kind: "schedule",
        title: "Schedule approved posts",
        subtitle: `${plan.days}-day cycle · ads need separate approval`,
        eyebrow: "SCHEDULING",
        status: statusFor("schedule"),
      },
      {
        id: "learning",
        kind: "learning",
        title: "Progress & report",
        subtitle: "Day-5 / day-13 evaluation, end-of-cycle report",
        eyebrow: "30-DAY CYCLE",
        status: statusFor("learning"),
      },
    ];
    return definitions.map((d) => ({
      id: d.id,
      type: "campaign",
      position: positions[d.id] ?? campaignCardPositions[d.id],
      dragHandle: ".canvas-card-handle",
      deletable: false,
      data: {
        ...d,
        active: d.id === selected,
        changed: latest?.node === d.id,
        open: onSelect,
      },
    }));
  }, [
    id,
    name,
    campaign,
    plan,
    positions,
    selected,
    latest?.node,
    approvals,
    stage,
    onSelect,
  ]);

  if (narrow) {
    return (
      <div
        className="campaign-canvas canvas-card-list"
        role="region"
        aria-label="Campaign cards"
        tabIndex={0}
      >
        {plannedNodes.map(({ id, data }) => (
          <CampaignCard key={id} id={id} data={data} />
        ))}
      </div>
    );
  }

  return (
    <SpatialCampaignCanvas
      project={project}
      plannedNodes={plannedNodes}
      onSelect={onSelect}
    />
  );
}

function SpatialCampaignCanvas({
  project,
  plannedNodes,
  onSelect,
}: {
  project: Project;
  plannedNodes: CampaignNode[];
  onSelect: (id: string) => void;
}) {
  const { updateProject } = useWorkspace();
  const { id, plan } = project;
  const [{ viewport: initialViewport, size: initialSize }] = useState(
    () => project.canvasLayout,
  );
  const instance = useRef<ReactFlowInstance<CampaignNode> | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const [nodes, setNodes, onNodesChange] =
    useNodesState<CampaignNode>(plannedNodes);
  useEffect(() => {
    setNodes((current) =>
      plannedNodes.map((node) => {
        const existing = current.find((item) => item.id === node.id);
        return {
          ...existing,
          ...node,
          position: existing?.dragging ? existing.position : node.position,
        };
      }),
    );
  }, [plannedNodes, setNodes]);
  const edges: Edge[] = useMemo(() => {
    const targets = [
      ["strategy", "left", "right"],
      ["copy", "top", "bottom"],
      ["visual", "right", "left"],
      ...(plan.reel ? [["reel", "right", "left"]] : []),
      ["schedule", "bottom", "top"],
      ["learning", "left", "right"],
    ];
    return targets.map(([id, from, to]) => ({
      id: `project-${id}`,
      source: "overview",
      target: id,
      sourceHandle: `out-${from}`,
      targetHandle: `in-${to}`,
      type: "default",
      selectable: false,
      focusable: false,
      deletable: false,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 14,
        height: 14,
        color: "var(--canvas-line)",
      },
      style: { stroke: "var(--canvas-line)", strokeWidth: 1.3 },
      className: id === "learning" ? "canvas-future-edge" : undefined,
    }));
  }, [plan.reel]);
  function updateLayout(updater: (layout: CanvasLayout) => CanvasLayout) {
    updateProject(id, (current) => ({
      ...current,
      canvasLayout: updater(current.canvasLayout),
    }));
  }
  function saveViewport(viewport: Viewport) {
    if (!container.current) return;
    const size = {
      width: container.current.clientWidth,
      height: container.current.clientHeight,
    };
    updateLayout((layout) => ({ ...layout, viewport, size }));
  }
  function arrange() {
    updateLayout((layout) => ({
      ...layout,
      positions: { ...campaignCardPositions },
    }));
    setNodes((current) =>
      current.map((n) => ({ ...n, position: campaignCardPositions[n.id] })),
    );
    requestAnimationFrame(() => {
      if (!container.current) return;
      void instance.current?.fitView({
        padding: 0.18,
        maxZoom: 1,
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 0
          : 300,
      });
    });
  }
  return (
    <div
      className="campaign-canvas"
      ref={container}
      role="region"
      aria-label="Free movement campaign canvas"
    >
      <ReactFlow<CampaignNode>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={(changes) => {
          onNodesChange(changes);
          const moved = changes.flatMap((change) =>
            change.type === "position" && change.position && !change.dragging
              ? [[change.id, change.position] as const]
              : [],
          );
          if (moved.length) {
            updateLayout((layout) => ({
              ...layout,
              positions: { ...layout.positions, ...Object.fromEntries(moved) },
            }));
          }
        }}
        onInit={(flow) => {
          instance.current = flow;
          if (initialViewport && initialSize && container.current)
            void flow.setViewport({
              ...initialViewport,
              x:
                initialViewport.x +
                (container.current.clientWidth - initialSize.width) / 2,
              y:
                initialViewport.y +
                (container.current.clientHeight - initialSize.height) / 2,
            });
        }}
        defaultViewport={initialViewport ?? { x: 0, y: 0, zoom: 0.8 }}
        fitView={!initialViewport}
        fitViewOptions={{ padding: 0.18, maxZoom: 1 }}
        minZoom={0.2}
        maxZoom={1.6}
        panOnScroll
        zoomOnScroll
        zoomActivationKeyCode={["Meta", "Control"]}
        panOnDrag
        zoomOnPinch
        preventScrolling
        nodesConnectable={false}
        edgesReconnectable={false}
        connectOnClick={false}
        deleteKeyCode={null}
        edgesFocusable={false}
        snapToGrid
        snapGrid={[20, 20]}
        onMoveEnd={(_, viewport) => saveViewport(viewport)}
        onPaneClick={() => onSelect("")}
        aria-label="Campaign canvas. Drag the background to move, use the controls to zoom, and drag card headers to arrange."
        proOptions={{ hideAttribution: false }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          color="var(--dc-border)"
          gap={22}
          size={1}
        />
        <CanvasControls arrange={arrange} />
      </ReactFlow>
      <div className="canvas-hint">
        Drag to explore · Pinch or Ctrl/⌘ + scroll to zoom
      </div>
    </div>
  );
}
