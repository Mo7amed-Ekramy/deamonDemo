import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUp,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronDown,
  Compass,
  Eye,
  FileText,
  Folder,
  LayoutGrid,
  Maximize2,
  MessageSquare,
  Minus,
  MousePointer2,
  PanelLeft,
  PanelRight,
  Plus,
  Sparkles,
  Type,
  Workflow,
} from "lucide-react";
import { Arrow } from "./ui";
import { usePrefersReducedMotion } from "./HeroChat";

/* An auto-playing replica of the real workspace: chat → campaign map → ad preview. */

type View = "chat" | "map" | "preview";

const STEPS: { view: View; key: string; dur: number }[] = [
  { view: "chat", key: "idle", dur: 700 },
  { view: "chat", key: "typing", dur: 1500 },
  { view: "chat", key: "sent", dur: 450 },
  { view: "chat", key: "thinking", dur: 1100 },
  { view: "chat", key: "reply", dur: 1500 },
  { view: "chat", key: "updated", dur: 1800 },
  { view: "map", key: "map", dur: 700 },
  { view: "map", key: "post", dur: 1300 },
  { view: "map", key: "select", dur: 2000 },
  { view: "preview", key: "scene0", dur: 1700 },
  { view: "preview", key: "scene1", dur: 1700 },
  { view: "preview", key: "scene2", dur: 1700 },
  { view: "preview", key: "approve", dur: 900 },
  { view: "preview", key: "approved", dur: 2400 },
];
const at = (key: string) => STEPS.findIndex((s) => s.key === key);

const TABS: { id: View; label: string; caption: string }[] = [
  { id: "chat", label: "Conversation", caption: "Ask for a change. The whole plan updates." },
  { id: "map", label: "Campaign map", caption: "Your whole campaign, connected on one map." },
  { id: "preview", label: "Post preview", caption: "See each post before you approve it." },
];

/* Clearly labelled sample business — not a real client, and no promised results. */
const BRIEF =
  "Sample business: we’re launching our autumn drinks in Cairo. Plan posts for Facebook and Instagram, with Egyptian Arabic captions.";
const FIRST_REPLY =
  "Here’s a warm, local direction for the autumn launch. Check my assumptions on the decision card, then review each post before anything publishes.";
const ASK = "Add a post about our autumn drinks for Instagram.";
const REPLY =
  "Post added to the plan for your approval. Video would be extra work — priced and approved by you first — so I haven’t added one.";

const SCENES = [
  { time: "Slide 1", text: "Start with the daily rush.", title: "Your day.\nA little too fast.", caption: "دوشة، مشاوير، وزحمة طول اليوم؟" },
  { time: "Slide 2", text: "Reveal the product.", title: "A little pause.\nA little autumn.", caption: "خدلك لحظة مع مشروبك الخريفي المفضل." },
  { time: "Slide 3", text: "Invite viewers to discover more.", title: "Autumn drinks.\nNow at Morrow.", caption: "جديد الموسم مستنيك في Morrow Coffee." },
];

/* Campaign map: a fixed 760×440 world scaled to fit, laid out like the real canvas. */
const WORLD = { w: 760, h: 440 };
const CARD = { w: 168, h: 92 };
type CardDef = {
  id: string;
  x: number;
  y: number;
  Icon: typeof Sparkles;
  eyebrow: string;
  title: string;
  sub: string;
  status: string;
};
const center = (x: number, y: number) => ({ x: WORLD.w / 2 + x, y: WORLD.h / 2 + y });

/** Counts 0 → total while `step === target`; full before/after as appropriate. */
function useProgress(step: number, target: number, total: number, ms: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (step < target) {
      setN(0);
      return;
    }
    if (step > target) {
      setN(total);
      return;
    }
    setN(0);
    const id = window.setInterval(
      () => setN((v) => (v >= total ? v : v + 1)),
      Math.max(10, ms / total),
    );
    return () => window.clearInterval(id);
  }, [step, target, total, ms]);
  return n;
}

/** Scale the map world to fit its container. */
function useFitScale<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () =>
      setScale(
        Math.min(1.25, el.clientWidth / (WORLD.w + 40), el.clientHeight / (WORLD.h + 90)),
      );
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, scale] as const;
}

function ChatView({ step }: { step: number }) {
  const typed = useProgress(step, at("typing"), ASK.length, 1250);
  const streamed = useProgress(step, at("reply"), Math.ceil(REPLY.length / 2), 1200) * 2;
  const typing = step <= at("typing");
  const sent = step >= at("sent");
  const replied = step >= at("reply");
  const updated = step >= at("updated");
  const streaming = step === at("reply") && streamed < REPLY.length;
  return (
    <div className="wr-chat">
      <div className="wr-log">
        <div className="wr-user">
          <p>{BRIEF}</p>
        </div>
        <div className="wr-agent">
          <span className="wr-d">d.</span>
          <div>
            <p>{FIRST_REPLY}</p>
            <div className="wr-attach">
              <FileText />
              <span>
                <strong>Autumn campaign plan</strong>
                <small>Open the current shared plan</small>
              </span>
              <ArrowUpRight />
            </div>
          </div>
        </div>
        {sent && (
          <div className="wr-user wr-pop">
            <p>{ASK}</p>
          </div>
        )}
        {step === at("thinking") && (
          <div className="wr-agent wr-pop">
            <span className="wr-d">d.</span>
            <span className="wr-dots">
              <i />
              <i />
              <i />
            </span>
          </div>
        )}
        {replied && (
          <div className="wr-agent wr-pop">
            <span className="wr-d">d.</span>
            <div>
              <p>
                {REPLY.slice(0, streamed)}
                {streaming && <span className="wr-caret" />}
              </p>
              {updated && (
                <div className="wr-changed wr-pop">
                  <Sparkles /> Plan updated · v2 <span>New post — waiting for approval</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      <div className={`wr-composer ${typing && typed > 0 ? "is-typing" : ""}`}>
        <span className={typing && typed > 0 ? "" : "wr-ph"}>
          {typing && typed > 0 ? ASK.slice(0, typed) : "Continue working on the sample plan…"}
          {typing && typed > 0 && <span className="wr-caret" />}
        </span>
        <div>
          <small>Demo agent · Egyptian Arabic</small>
          <span className={`wr-send ${typing && typed === ASK.length ? "is-ready" : ""}`}>
            <ArrowUp />
          </span>
        </div>
      </div>
    </div>
  );
}

function MapView({ step }: { step: number }) {
  const [ref, scale] = useFitScale<HTMLDivElement>();
  const v2 = step >= at("updated");
  const post = step >= at("post");
  const selected = step >= at("select");
  const approved = step >= at("approved");
  const cards: CardDef[] = [
    { id: "overview", x: 0, y: 0, Icon: Sparkles, eyebrow: "SAMPLE BUSINESS", title: "Morrow Coffee", sub: "Autumn launch · sample", status: `Plan · v${v2 ? 2 : 1}` },
    { id: "strategy", x: -193, y: -118, Icon: Compass, eyebrow: "THE DIRECTION", title: "Campaign strategy", sub: "Your everyday autumn ritual", status: approved ? "Approved" : "Ready to review" },
    { id: "copy", x: 0, y: -161, Icon: Type, eyebrow: "THE WORDS", title: "Ad copy", sub: "3 Egyptian Arabic captions", status: "Preview ready" },
    { id: "visual", x: 193, y: -105, Icon: LayoutGrid, eyebrow: "THE LOOK", title: "Visual concepts", sub: "Facebook + Instagram", status: "Preview ready" },
    { id: "schedule", x: 0, y: 155, Icon: Calendar, eyebrow: "THE ROLLOUT", title: "Publishing", sub: "Facebook + Instagram", status: approved ? "Posts approved · ads separate" : "Awaiting your approval" },
    { id: "learning", x: -193, y: 99, Icon: Sparkles, eyebrow: "WHAT COMES NEXT", title: "Progress & report", sub: "Day 5, day 13, end of cycle", status: "After posts publish" },
    ...(post
      ? [{ id: "post", x: 193, y: 105, Icon: LayoutGrid, eyebrow: "THE POST", title: "New Instagram post", sub: "Copy + design together", status: "Waiting for approval" }]
      : []),
  ];
  const o = center(0, 0);
  const edge = (c: CardDef) => {
    const t = center(c.x, c.y);
    if (c.x === 0) return `M${o.x} ${o.y} L${t.x} ${t.y}`;
    const mx = (o.x + t.x) / 2;
    return `M${o.x} ${o.y} C${mx} ${o.y}, ${mx} ${t.y}, ${t.x} ${t.y}`;
  };
  const postPos = center(193, 105);
  return (
    <div className="wr-map" ref={ref}>
      <div className="wr-map-heading">
        <span>CAMPAIGN WORKSPACE</span>
        <strong>Sample plan, connected.</strong>
      </div>
      <div
        className="wr-world"
        style={{ width: WORLD.w, height: WORLD.h, transform: `translate(-50%, -50%) scale(${scale})` }}
      >
        <svg className="wr-edges" viewBox={`0 0 ${WORLD.w} ${WORLD.h}`}>
          {cards
            .filter((c) => c.id !== "overview")
            .map((c) => (
              <path
                key={c.id}
                d={edge(c)}
                className={`${c.id === "post" ? "wr-edge-new" : ""} ${c.id === "learning" ? "wr-edge-future" : ""}`}
                pathLength={1}
              />
            ))}
        </svg>
        {cards.map((c) => {
          const p = center(c.x, c.y);
          return (
            <div
              key={c.id}
              className={`wr-card wr-card-${c.id} ${c.id === "post" ? "is-new" : ""} ${c.id === "post" && selected ? "is-active" : ""}`}
              style={{ left: p.x - CARD.w / 2, top: p.y - CARD.h / 2, width: CARD.w, height: CARD.h }}
            >
              <span className="wr-card-top">
                <span className="wr-card-icon">
                  <c.Icon />
                </span>
                {c.eyebrow}
              </span>
              <strong>{c.title}</strong>
              <small>{c.sub}</small>
              <span className="wr-card-status">
                {c.status} <ArrowUpRight />
              </span>
            </div>
          );
        })}
        {post && (
          <span
            className={`wr-cursor ${selected ? "is-there" : ""}`}
            style={
              {
                "--tx": `${postPos.x + 30}px`,
                "--ty": `${postPos.y + 10}px`,
              } as CSSProperties
            }
          >
            <MousePointer2 />
          </span>
        )}
      </div>
      <div className="wr-controls">
        <Minus />
        <span>80%</span>
        <Plus />
        <i />
        <Maximize2 />
        <LayoutGrid />
      </div>
    </div>
  );
}

function PreviewView({ step }: { step: number }) {
  const scene = Math.min(2, Math.max(0, step - at("scene0")));
  const playing = step >= at("scene0") && step <= at("scene2");
  const clicking = step === at("approve");
  const approved = step >= at("approved");
  return (
    <div className="wr-preview">
      <div className="wr-phone">
        <div className="wr-bars">
          {SCENES.map((s, i) => (
            <span key={s.time}>
              <i
                className={
                  i < scene || (!playing && i <= scene)
                    ? "is-full"
                    : i === scene
                      ? "is-filling"
                      : ""
                }
                style={{ animationDuration: `${STEPS[at("scene0")].dur}ms` }}
              />
            </span>
          ))}
        </div>
        <div className="wr-phone-top">
          <span className="wr-d">m</span>
          <b>morrow.coffee</b>
          <small>Sponsored</small>
        </div>
        <div key={scene} className={`wr-scene wr-scene-${scene}`}>
          <em>{SCENES[scene].title}</em>
        </div>
        <p className="wr-cap" lang="ar" dir="rtl">
          {SCENES[scene].caption}
        </p>
      </div>
      <div className="wr-board">
        <span className="wr-kicker">POST PREVIEW · SAMPLE</span>
        <h4>See the post before you approve it.</h4>
        <ol>
          {SCENES.map((s, i) => (
            <li key={s.time} className={i === scene ? "is-on" : i < scene ? "is-done" : ""}>
              <span>{s.time}</span>
              {s.text}
            </li>
          ))}
        </ol>
        <span className={`wr-approve ${clicking ? "is-pressing" : ""} ${approved ? "is-done" : ""}`}>
          {approved ? (
            <>
              <Check /> Post approved
            </>
          ) : (
            "Approve this post"
          )}
        </span>
      </div>
    </div>
  );
}

export function WorkspaceReplay() {
  const reduced = usePrefersReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [step, setStep] = useState(reduced ? at("updated") : 0);
  const view = STEPS[step].view;

  useEffect(() => {
    const el = frame.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      threshold: 0.25,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || reduced) return;
    const t = window.setTimeout(
      () => setStep((s) => (s + 1) % STEPS.length),
      STEPS[step].dur,
    );
    return () => window.clearTimeout(t);
  }, [step, inView, reduced]);

  function jump(target: View) {
    const first = STEPS.findIndex((s) => s.view === target);
    const last = STEPS.length - 1 - [...STEPS].reverse().findIndex((s) => s.view === target);
    setStep(reduced ? last : first);
  }

  const updated = step >= at("updated");
  const caption = TABS.find((t) => t.id === view)?.caption;

  return (
    <>
      <div className="hm-tabs hm-reveal" aria-label="Workspace views">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={view === id}
            onClick={() => jump(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        className="hm-browser hm-reveal"
        ref={frame}
        data-step={STEPS[step].key}
        data-playing={inView && !reduced ? "true" : "false"}
      >
        <div className="hm-browser-bar" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>daemon · Sample business: Morrow Coffee</span>
          <em className="hm-live-badge">
            <b /> Sample
          </em>
        </div>
        <div
          className="wr"
          role="img"
          aria-label="Animated replay with a clearly labelled sample business, Morrow Coffee: a request to add an Instagram post is sent in the chat, the campaign map gains a New Instagram post card waiting for approval, and the post preview plays before the owner approves that post. Video is extra work, priced and approved first."
        >
          <div className="wr-app" aria-hidden="true">
            <aside className="wr-side">
              <div className="wr-logo">
                <span /> daemon <PanelLeft />
              </div>
              <div className="wr-label">
                SAMPLE PROJECT <Plus />
              </div>
              <div className="wr-folder">
                <ChevronDown />
                <Folder />
                Morrow Coffee (sample)
                <Plus />
              </div>
              <div className="wr-chats">
                <span className="is-on">
                  <MessageSquare /> Campaign planning
                  {step >= at("reply") && step <= at("updated") && <i />}
                </span>
                <span>
                  <MessageSquare /> Creative review
                </span>
              </div>
              <div className="wr-profile">
                <span>MC</span>
                <div>
                  <strong>Morrow Coffee</strong>
                  <small>Sample business</small>
                </div>
              </div>
            </aside>
            <div className="wr-main">
              <header className="wr-head">
                <div>
                  <small>Sample business · Morrow Coffee</small>
                  <strong>Campaign planning</strong>
                </div>
                <span>
                  Home <ArrowUpRight />
                </span>
              </header>
              <nav className="wr-tabs">
                <span className={view === "chat" ? "is-on" : ""}>
                  <MessageSquare /> Chat
                </span>
                <span className={view === "map" ? "is-on" : ""}>
                  <Workflow /> Campaign map
                </span>
                <span className={view === "preview" ? "is-on" : ""}>
                  <Eye /> Ad preview
                </span>
                <span className={`wr-outputs ${updated ? "is-bumped" : ""}`} key={updated ? "5" : "4"}>
                  <PanelRight /> <em>Outputs</em> {updated ? 5 : 4}
                </span>
              </nav>
              <div className="wr-body" key={view}>
                {view === "chat" && <ChatView step={step} />}
                {view === "map" && <MapView step={step} />}
                {view === "preview" && <PreviewView step={step} />}
              </div>
            </div>
          </div>
        </div>
        <div className="wr-foot">
          <span>{caption}</span>
          <Link className="hm-link" to="/app">
            Open the demo workspace <Arrow />
          </Link>
        </div>
      </div>
    </>
  );
}
