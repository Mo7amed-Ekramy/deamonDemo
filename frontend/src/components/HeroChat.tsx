import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { CalendarCheck, CircleCheck, SendHorizontal } from "lucide-react";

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

/*
 * The only launch channels are Facebook and Instagram, so those are the
 * only channel glyphs anywhere on the landing page.
 */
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
/* Scripted chat demo: the real flow — question, plan, approval        */
/* ------------------------------------------------------------------ */

const PROMPT =
  "I run a coffee shop in Cairo. Can you plan this month's posts?";

/* Stages: 0 typing · 1 sent, Daemon typing · 2 questions + plan · 3 approval */
const FINAL_STAGE = 3;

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
      [500, 1300, 2200].forEach((gap, i) => {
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

const planRows: [string, string][] = [
  ["Channels", "Facebook + Instagram"],
  ["First, I need", "What you sell · who it's for · your goal"],
  [
    "Monthly ceiling",
    "You set it — it includes ads, management, production and tax",
  ],
];

export function HeroChat() {
  const [ref, inView] = useInView<HTMLDivElement>();
  const { stage, typed } = useChatScript(inView);
  const composing = stage === 0;

  return (
    <div
      ref={ref}
      className="dp-hero-chat"
      role="img"
      aria-label="Animated sample flow: a business owner asks Daemon to plan this month's posts. Daemon asks what they sell, who it is for, their goal and their monthly ceiling, shows a sample decision card for Facebook and Instagram, and waits for the owner to approve each post. Ad launch needs a separate approval, and nothing publishes before that."
    >
      <div className="dp-chat-window" aria-hidden="true">
        <header className="dp-chat-head">
          <span className="dp-agent-avatar">d.</span>
          <div className="dp-chat-title">
            <strong>Daemon</strong>
            <span>
              <i className="dp-online" /> Plan in chat · approve first
            </span>
          </div>
          {stage >= 2 && (
            <span className="dp-live-chip dp-pop">
              <i /> Plan to review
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
                <p>
                  Happy to. Before I plan anything, tell me what you sell,
                  who it's for, your goal, and your monthly ceiling. Here is
                  the shape of the plan — check my assumptions and edit
                  anything:
                </p>
                <div className="dp-result">
                  <div className="dp-result-top">
                    <div>
                      <span>Sample decision card</span>
                      <strong
                        style={{
                          fontSize: 19,
                          letterSpacing: "-0.02em",
                          color: "inherit",
                        }}
                      >
                        This month, in plain sight
                      </strong>
                    </div>
                    <span className="dp-up-chip">
                      <CircleCheck /> You approve first
                    </span>
                  </div>
                  <dl
                    style={{
                      display: "grid",
                      gap: 8,
                      margin: "12px 0 0",
                      fontSize: 12,
                      lineHeight: 1.45,
                    }}
                  >
                    {planRows.map(([label, value]) => (
                      <div
                        key={label}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "118px 1fr",
                          gap: 10,
                        }}
                      >
                        <dt style={{ color: "var(--dp-muted)" }}>{label}</dt>
                        <dd style={{ margin: 0, fontWeight: 600 }}>{value}</dd>
                      </div>
                    ))}
                  </dl>
                  {stage >= 3 && (
                    <div className="dp-crowd dp-pop">
                      <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5 }}>
                        <strong>Next:</strong> approve each post when it's
                        ready. Launching ads is a separate approval — nothing
                        publishes or spends before you say so.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className={`dp-composer ${composing ? "is-typing" : ""}`}>
          <span className={composing ? "" : "dp-placeholder"}>
            {composing ? PROMPT.slice(0, typed) : "Tell Daemon about your business…"}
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
              <CircleCheck />
            </span>
            <span>
              Waiting for your approval
              <small>Nothing publishes yet</small>
            </span>
          </div>
          <div className="dp-float dp-float-visitors dp-pop" aria-hidden="true">
            <span className="dp-float-icon">
              <CalendarCheck />
            </span>
            <span>
              Ad launch
              <small>Separate approval, later</small>
            </span>
          </div>
        </>
      )}
      <span className="dp-art-sample" aria-hidden="true">
        SAMPLE FLOW · ILLUSTRATIVE
      </span>
    </div>
  );
}
