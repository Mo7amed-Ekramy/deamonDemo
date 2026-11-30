import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import {
  SendHorizontal,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

export function usePrefersReducedMotion() {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** Only animate while the element is on screen. */
function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) =>
      setInView(entry.isIntersecting),
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, inView] as const;
}

/** Counts from 0 to `target` once `run` turns true. */
function useCountUp(target: number, run: boolean, duration = 1600) {
  const reduced = usePrefersReducedMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!run) {
      setValue(0);
      return;
    }
    if (reduced) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, run, duration, reduced]);
  return value;
}

/* ------------------------------------------------------------------ */
/* Decorative animated backdrop                                        */
/* ------------------------------------------------------------------ */

const PARTICLES = [
  [8, 0, 9, 4],
  [17, 3.2, 11, 3],
  [29, 1.4, 10, 5],
  [41, 5.1, 12, 3],
  [53, 2.3, 9, 4],
  [62, 6.4, 11, 6],
  [71, 0.8, 10, 3],
  [79, 4.2, 12, 5],
  [87, 2.9, 9, 4],
  [94, 5.8, 11, 3],
] as const;

/* Simple social glyphs (24×24, white on a coloured tile) */
const W = "#fff";
export const SOCIAL: {
  name: string;
  label: string;
  bg: string;
  glyph: ReactNode;
  pos: [top: number, left: number, size: number, blur: number, rot: number];
}[] = [
  {
    name: "instagram",
    label: "Instagram",
    bg: "linear-gradient(45deg,#f9a825,#e1306c 55%,#833ab4)",
    glyph: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="5" fill="none" stroke={W} strokeWidth="2" />
        <circle cx="12" cy="12" r="3.6" fill="none" stroke={W} strokeWidth="2" />
        <circle cx="16.6" cy="7.4" r="1.2" fill={W} />
      </>
    ),
    pos: [8, 39, 62, 2, -12],
  },
  {
    name: "facebook",
    label: "Facebook",
    bg: "#1877f2",
    glyph: (
      <path
        fill={W}
        d="M13.5 21v-7h2.4l.4-3h-2.8V9.2c0-.9.3-1.5 1.5-1.5h1.4V5.1c-.3 0-1.1-.1-2.1-.1-2.1 0-3.6 1.3-3.6 3.7V11H8.3v3h2.4v7z"
      />
    ),
    pos: [60, 37, 52, 1.5, 10],
  },
  {
    name: "youtube",
    label: "YouTube",
    bg: "#ff0033",
    glyph: <path fill={W} d="M9.5 7.5v9l7.5-4.5z" />,
    pos: [1, 80, 50, 2, 8],
  },
  {
    name: "tiktok",
    label: "TikTok",
    bg: "#111",
    glyph: (
      <path
        fill={W}
        d="M14 4h2.6c.2 1.7 1.4 3 3.2 3.2v2.6c-1.2 0-2.3-.4-3.2-1v5.7a5 5 0 1 1-5-5h.4v2.7h-.4a2.3 2.3 0 1 0 2.4 2.3z"
      />
    ),
    pos: [74, 96.6, 42, 1.5, -8],
  },
  {
    name: "whatsapp",
    label: "WhatsApp",
    bg: "#25d366",
    glyph: (
      <>
        <path d="M12 4a8 8 0 0 0-6.9 12L4 20l4.1-1.1A8 8 0 1 0 12 4z" fill="none" stroke={W} strokeWidth="1.8" />
        <path
          fill={W}
          d="M9.5 8.8c.2-.4.5-.4.7-.4h.5c.2 0 .4.1.5.4l.6 1.4c.1.2 0 .4-.1.6l-.4.5c-.1.1-.1.3 0 .5.5.9 1.3 1.6 2.2 2.1.2.1.4.1.5 0l.5-.6c.2-.2.4-.2.6-.1l1.4.7c.2.1.3.3.3.5v.4c0 .3-.2.6-.5.8-.6.4-1.4.5-2.1.2-2-.8-3.6-2.3-4.5-4.3-.3-.7-.3-1.6.3-2.2z"
        />
      </>
    ),
    pos: [46, 0.6, 44, 2, 12],
  },
  {
    name: "linkedin",
    label: "LinkedIn",
    bg: "#0a66c2",
    glyph: (
      <path
        d="M7.5 10.5v7M7.5 6.8v.1M11.5 17.5v-4a2.5 2.5 0 0 1 5 0v4M11.5 10.5v7"
        fill="none"
        stroke={W}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    ),
    pos: [4, 15, 40, 2.5, -6],
  },
  {
    name: "x",
    label: "X",
    bg: "#2a2a2a",
    glyph: (
      <path d="M6 6l12 12M18 6L6 18" stroke={W} strokeWidth="2.4" strokeLinecap="round" />
    ),
    pos: [92, 24, 40, 2.5, 6],
  },
  {
    name: "heart",
    label: "Likes",
    bg: "#ff3b5c",
    glyph: (
      <path
        fill={W}
        d="M12 19s-7-4.4-7-9.3A3.8 3.8 0 0 1 12 7.6a3.8 3.8 0 0 1 7 2.1C19 14.6 12 19 12 19z"
      />
    ),
    pos: [34, 43, 38, 1.5, -14],
  },
  {
    name: "like",
    label: "Reactions",
    bg: "#4c8dff",
    glyph: (
      <path
        fill={W}
        d="M8 10.5h-2.5v8H8zM9.5 18.5h6.6c.8 0 1.4-.5 1.6-1.3l1.2-4.9c.2-.9-.5-1.8-1.5-1.8h-3.6l.6-3c.1-.8-.5-1.5-1.3-1.5L9.5 10z"
      />
    ),
    pos: [40, 97, 40, 2, 10],
  },
];

export function HeroBackdrop() {
  return (
    <div className="dp-hero-bg" aria-hidden="true">
      <span className="dp-blob dp-blob-a" />
      <span className="dp-blob dp-blob-b" />
      <span className="dp-blob dp-blob-c" />
      {SOCIAL.map(({ name, bg, glyph, pos: [top, left, size, blur, rot] }, i) => (
        <span
          key={name}
          className={`dp-social dp-social-${name}`}
          style={
            {
              top: `${top}%`,
              left: `${left}%`,
              width: size,
              height: size,
              background: bg,
              filter: `blur(${blur}px)`,
              "--rot": `${rot}deg`,
              animationDelay: `${-i * 1.7}s`,
            } as CSSProperties
          }
        >
          <svg viewBox="0 0 24 24">{glyph}</svg>
        </span>
      ))}
      {PARTICLES.map(([left, delay, duration, size], i) => (
        <i
          key={i}
          style={{
            left: `${left}%`,
            width: size,
            height: size,
            animationDelay: `${delay}s`,
            animationDuration: `${duration}s`,
          }}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Typewriter headline word                                            */
/* ------------------------------------------------------------------ */

export function TypedWords({ words }: { words: string[] }) {
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [length, setLength] = useState(words[0].length);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (reduced) return;
    const word = words[index];
    let delay: number;
    let next: () => void;
    if (!deleting && length < word.length) {
      delay = 75;
      next = () => setLength(length + 1);
    } else if (!deleting) {
      delay = 2200;
      next = () => setDeleting(true);
    } else if (length > 0) {
      delay = 38;
      next = () => setLength(length - 1);
    } else {
      delay = 280;
      next = () => {
        setDeleting(false);
        setIndex((index + 1) % words.length);
      };
    }
    const timer = window.setTimeout(next, delay);
    return () => window.clearTimeout(timer);
  }, [reduced, words, index, length, deleting]);

  const shown = reduced ? words[0] : words[index].slice(0, length);
  return (
    <span className="dp-typed" aria-hidden="true">
      {shown}
      <span className="dp-caret" />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Scripted chat demo: one message in, growth out                      */
/* ------------------------------------------------------------------ */

const PROMPT = "I want more customers and more sales this month.";

/* Stages: 0 typing · 1 sent, Daemon typing · 2 sales result · 3 customers arriving */
const FINAL_STAGE = 3;

/** Counts up to 1,240, then keeps ticking up live while the card is shown. */
function LiveCustomers({ run }: { run: boolean }) {
  const reduced = usePrefersReducedMotion();
  const base = useCountUp(1240, run, 1800);
  const [extra, setExtra] = useState(0);
  const [tick, setTick] = useState<{ id: number; inc: number } | null>(null);

  useEffect(() => {
    setExtra(0);
    setTick(null);
    if (!run || reduced) return;
    let id = 0;
    let timer = 0;
    const step = () => {
      const inc = 1 + Math.floor(Math.random() * 4);
      id += 1;
      setExtra((e) => e + inc);
      setTick({ id, inc });
      timer = window.setTimeout(step, 850 + Math.random() * 650);
    };
    timer = window.setTimeout(step, 2000);
    return () => window.clearTimeout(timer);
  }, [run, reduced]);

  return (
    <div className="dp-customers">
      <div>
        <span className="dp-customers-label">
          <Users /> New customers
        </span>
        <strong key={tick?.id ?? 0} className="dp-customers-count">
          +{(base + extra).toLocaleString("en-US")}
        </strong>
      </div>
      {tick && (
        <span key={tick.id} className="dp-tick">
          <TrendingUp /> +{tick.inc}
        </span>
      )}
    </div>
  );
}

function useChatScript(active: boolean) {
  const reduced = usePrefersReducedMotion();
  // Open on a finished conversation so the hero is never empty, then replay the cycle.
  const [stage, setStage] = useState(FINAL_STAGE);
  const [typed, setTyped] = useState(PROMPT.length);

  useEffect(() => {
    if (reduced) {
      setStage(FINAL_STAGE);
      setTyped(PROMPT.length);
      return;
    }
    if (!active) return;
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) =>
      timers.push(window.setTimeout(fn, ms));

    const run = () => {
      setStage(0);
      setTyped(0);
      let t = 700;
      for (let i = 1; i <= PROMPT.length; i++) {
        at(t, () => setTyped(i));
        t += 34 + (PROMPT[i - 1] === " " ? 25 : 0);
      }
      [500, 1300, 1700].forEach((gap, i) => {
        t += gap;
        at(t, () => setStage(i + 1));
      });
      at(t + 6500, run);
    };
    setStage(FINAL_STAGE);
    setTyped(PROMPT.length);
    at(5000, run);
    return () => timers.forEach(window.clearTimeout);
  }, [reduced, active]);

  return { stage, typed };
}

const LINE =
  "M0 72.8 C 24 71.5, 40 67.6, 62 68.9 S 104 62.4, 126 58.5 S 168 52, 190 42.9 S 232 32.5, 254 22.1 S 290 10.4, 312 6.5";

function SalesChart() {
  return (
    <svg className="dp-chart" viewBox="0 0 320 81" aria-hidden="true">
      <defs>
        <linearGradient id="dp-chart-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[20, 40, 60].map((y) => (
        <line key={y} className="dp-chart-grid" x1="0" x2="320" y1={y} y2={y} />
      ))}
      <path
        className="dp-chart-area"
        d={`${LINE} L312 81 L0 81 Z`}
        fill="url(#dp-chart-fill)"
      />
      <path
        className="dp-chart-line"
        d={LINE}
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        pathLength={1}
      />
      <circle className="dp-chart-halo" cx="312" cy="6.5" r="6" />
      <circle className="dp-chart-dot" cx="312" cy="6.5" r="4.5" />
    </svg>
  );
}

export function HeroChat() {
  const [ref, inView] = useInView<HTMLDivElement>();
  const { stage, typed } = useChatScript(inView);
  const composing = stage === 0;
  const sales = useCountUp(164, stage >= 2, 1800);

  return (
    <div
      ref={ref}
      className="dp-hero-chat"
      role="img"
      aria-label="Animated example: a business owner sends Daemon one message asking for more customers and sales. Daemon replies with a sample result: weekend sales up 164% on a rising line chart, and a new-customer count climbing past 1,240."
    >
      <div className="dp-chat-window" aria-hidden="true">
        <header className="dp-chat-head">
          <span className="dp-agent-avatar">d.</span>
          <div className="dp-chat-title">
            <strong>Daemon</strong>
            <span>
              <i className="dp-online" /> Your AI marketing team
            </span>
          </div>
          {stage >= 2 && (
            <span className="dp-live-chip dp-pop">
              <i /> Campaign live
            </span>
          )}
        </header>

        <div className="dp-chat-body">
          {stage >= 1 && (
            <div className="dp-msg dp-msg-user dp-pop">
              <p>{PROMPT}</p>
              <span className="dp-mini-avatar">MC</span>
            </div>
          )}

          {stage === 1 && (
            <div className="dp-msg dp-msg-agent dp-pop">
              <span className="dp-agent-avatar">d.</span>
              <span className="dp-typing">
                <i />
                <i />
                <i />
              </span>
            </div>
          )}

          {stage >= 2 && (
            <div className="dp-msg dp-msg-agent dp-pop">
              <span className="dp-agent-avatar">d.</span>
              <div className="dp-reply">
                <p>Done. Your campaign is live, and it’s working. 🚀</p>
                <div className="dp-result">
                  <div className="dp-result-top">
                    <div>
                      <span>Sales this month</span>
                      <strong>
                        +{sales}
                        <small>%</small>
                      </strong>
                    </div>
                    <span className="dp-up-chip">
                      <TrendingUp /> Growing
                    </span>
                  </div>
                  <SalesChart />
                  <div className="dp-chart-axis">
                    <span>Week 1</span>
                    <span>Week 2</span>
                    <span>Week 3</span>
                    <span>Week 4</span>
                  </div>
                  {stage >= 3 && (
                    <div className="dp-crowd dp-pop">
                      <LiveCustomers run={stage >= 3} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className={`dp-composer ${composing ? "is-typing" : ""}`}>
          <span className={composing ? "" : "dp-placeholder"}>
            {composing ? PROMPT.slice(0, typed) : "Ask Daemon for more…"}
            {composing && <span className="dp-caret" />}
          </span>
          <span
            className={`dp-send ${composing && typed === PROMPT.length ? "is-ready" : ""}`}
          >
            <SendHorizontal />
          </span>
        </div>
      </div>

      {stage >= 3 && (
        <>
          <div className="dp-float dp-float-order dp-pop" aria-hidden="true">
            <span className="dp-float-icon">
              <ShoppingBag />
            </span>
            <span>
              New order
              <small>Just now · Cairo</small>
            </span>
          </div>
          <div className="dp-float dp-float-visitors dp-pop" aria-hidden="true">
            <span className="dp-float-icon">
              <Users />
            </span>
            <span>
              86 people visiting now
              <small>From your new campaign</small>
            </span>
          </div>
        </>
      )}
      <span className="dp-art-sample" aria-hidden="true">
        SAMPLE RESULTS · ILLUSTRATIVE
      </span>
    </div>
  );
}
