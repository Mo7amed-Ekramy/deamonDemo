import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  CalendarCheck,
  ChartNoAxesCombined,
  Check,
  CheckCheck,
  CircleCheck,
  Compass,
  Megaphone,
  MessagesSquare,
  Palette,
  Play,
  Plus,
  ScanSearch,
  SendHorizontal,
  Store,
  TrendingUp,
} from "lucide-react";
import {
  Arrow,
  ButtonLink,
  Logo,
  PublicShell,
  ThemeToggle,
} from "../components/ui";
import {
  HeroBackdrop,
  HeroChat,
  SOCIAL,
  TypedWords,
} from "../components/HeroChat";

const growthWords = [
  "Real growth.",
  "More sales.",
  "Bigger reach.",
  "Loyal fans.",
];

const channels = SOCIAL.filter(
  ({ name }) => name !== "heart" && name !== "like" && name !== "youtube" && name !== "x",
);

const steps = [
  {
    Icon: MessagesSquare,
    title: "Tell Daemon your goal",
    text: "One message about what you want to grow.",
  },
  {
    Icon: CircleCheck,
    title: "Approve the plan",
    text: "Your AI team builds the campaign. You make the call.",
  },
  {
    Icon: TrendingUp,
    title: "Watch it grow",
    text: "More reach, more customers, more sales.",
  },
];

const shots = {
  chat: {
    label: "Conversation",
    image: "/images/workspace-chat.png",
    alt: "Project conversations and shared campaign outputs in Daemon",
    caption: "Every chat moves the same campaign forward.",
  },
  map: {
    label: "Campaign map",
    image: "/images/workspace-map.png",
    alt: "Campaign map connecting strategy, copy, visuals, reel and publishing",
    caption: "Your whole campaign, on one map.",
  },
  preview: {
    label: "Creative preview",
    image: "/images/workspace-creative.png",
    alt: "Three-scene product reel storyboard preview",
    caption: "See exactly what your audience will see.",
  },
};

const services = [
  {
    Icon: ScanSearch,
    title: "Market research",
    text: "Know your market and your competitors.",
  },
  {
    Icon: Compass,
    title: "Campaign strategy",
    text: "A clear plan built around your goal.",
  },
  {
    Icon: Megaphone,
    title: "Copy that sells",
    text: "Captions and ads in your brand’s voice.",
  },
  {
    Icon: Palette,
    title: "Visuals & video",
    text: "Designs and storyboards ready to post.",
  },
  {
    Icon: CalendarCheck,
    title: "Publishing",
    text: "The right channels, at the right time.",
  },
  {
    Icon: ChartNoAxesCombined,
    title: "Results that compound",
    text: "Every campaign makes the next one smarter.",
  },
];

const plans = [
  {
    role: "business",
    name: "Business",
    Icon: Store,
    eyebrow: "FOR YOUR BRAND",
    text: "Grow one brand with your own AI marketing team.",
    features: [
      "Your brand workspace",
      "Connected campaign chats",
      "Creative previews & revisions",
      "Approve before anything goes live",
    ],
  },
  {
    role: "agency",
    name: "Agency",
    Icon: Building2,
    eyebrow: "FOR YOUR CLIENTS",
    text: "Run every client’s growth from one place.",
    features: [
      "A separate workspace per client",
      "Team roles & collaboration",
      "Plans, previews & approvals",
      "A shared agency playbook",
    ],
  },
] as const;

const faqs = [
  [
    "Is Daemon for businesses or agencies?",
    "Both. Businesses grow their own brand. Agencies manage their team and a separate workspace for each client.",
  ],
  [
    "Does anything go live without my approval?",
    "No. You review and approve every plan first. Publishing is simulated in this demo.",
  ],
  [
    "Can I keep working in a new chat?",
    "Yes. Every chat in a project works on the same campaign, so nothing gets lost.",
  ],
  [
    "Which language is the content in?",
    "The interface is in English. Your campaign content follows your target market, language and tone.",
  ],
];

/** Adds `is-in` to `.hm-reveal` elements as they scroll into view. */
function useScrollReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".hm-reveal");
    if (typeof IntersectionObserver === "undefined") {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }),
      { rootMargin: "0px 0px -8% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function SectionHead({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: ReactNode;
  text?: string;
}) {
  return (
    <div className="hm-head hm-reveal">
      <span className="hm-pill">{eyebrow}</span>
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
}

const delay = (i: number) => ({ "--i": i }) as CSSProperties;

export function HomePage() {
  const [shot, setShot] = useState<keyof typeof shots>("chat");
  useScrollReveal();

  return (
    <PublicShell>
      <header className="dp-nav dp-wrap">
        <Logo />
        <nav aria-label="Main navigation">
          <a href="#product">Product</a>
          <a href="#workspace">Workspace</a>
          <a href="#services">Services</a>
          <a href="#pricing">Pricing</a>
        </nav>
        <div className="dp-nav-actions">
          <ThemeToggle />
          <Link className="dp-text-button" to="/login">
            Log in
          </Link>
          <ButtonLink to="/signup">
            Get started <Arrow />
          </ButtonLink>
        </div>
      </header>
      <main id="main-content">
        <section className="dp-hero dp-wrap" aria-labelledby="hero-heading">
          <HeroBackdrop />
          <div className="dp-hero-copy">
            <div className="dp-eyebrow dp-hero-pill">
              <span className="dp-live-dot" />
              AI MARKETING AGENCY · BUILT FOR EGYPT
            </div>
            <h1 id="hero-heading">
              <span className="sr-only">Daemon Agent. Real growth.</span>
              <span aria-hidden="true">
                Daemon Agent.
                <br />
                <TypedWords words={growthWords} />
              </span>
            </h1>
            <p>
              Send one message. Your AI marketing team turns it into a
              campaign that brings more people to your door and more sales to
              your business.
            </p>
            <div className="dp-action-row">
              <ButtonLink to="/signup">
                Start growing with Daemon <Arrow />
              </ButtonLink>
              <a className="dp-button dp-outline" href="#workspace">
                See it in action <Play />
              </a>
            </div>
            <div className="dp-hero-foot">
              <span>
                <Building2 />
                For agencies & businesses
              </span>
              <span>
                <CheckCheck />
                Nothing launches without your approval
              </span>
            </div>
          </div>
          <HeroChat />
        </section>

        {/* Channels */}
        <section className="hm-channels" aria-label="Channels Daemon markets on">
          <p className="dp-wrap">Reach customers wherever they scroll</p>
          <div className="hm-marquee">
            <ul className="hm-track">
              {[...channels, ...channels].map(({ name, label, bg, glyph }, i) => (
                <li
                  key={`${name}-${i}`}
                  className="hm-chip"
                  aria-hidden={i >= channels.length || undefined}
                >
                  <span className="hm-chip-icon" style={{ background: bg }}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      {glyph}
                    </svg>
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* How it works */}
        <section id="product" className="hm-section dp-wrap">
          <SectionHead
            eyebrow="HOW IT WORKS"
            title={
              <>
                Three steps.
                <br />
                <span>Real results.</span>
              </>
            }
          />
          <ol className="hm-steps">
            {steps.map(({ Icon, title, text }, i) => (
              <li key={title} className="hm-step hm-reveal" style={delay(i)}>
                <span className="hm-step-num">0{i + 1}</span>
                <span className="hm-icon">
                  <Icon aria-hidden="true" />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Workspace */}
        <section id="workspace" className="hm-section hm-band">
          <div className="dp-wrap">
            <SectionHead
              eyebrow="INSIDE DAEMON"
              title={
                <>
                  See your campaign
                  <br />
                  <span>before it goes live.</span>
                </>
              }
            />
            <div className="hm-tabs hm-reveal" aria-label="Workspace views">
              {Object.entries(shots).map(([key, value]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={shot === key}
                  onClick={() => setShot(key as keyof typeof shots)}
                >
                  {value.label}
                </button>
              ))}
            </div>
            <figure className="hm-browser hm-reveal">
              <div className="hm-browser-bar" aria-hidden="true">
                <i />
                <i />
                <i />
                <span>daemon · Morrow Coffee</span>
              </div>
              <img
                className="hm-shot"
                src={shots[shot].image}
                alt={shots[shot].alt}
                width="1920"
                height="960"
                loading="lazy"
              />
              <figcaption>
                <span>{shots[shot].caption}</span>
                <Link className="hm-link" to="/app">
                  Explore the workspace <Arrow />
                </Link>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Services */}
        <section id="services" className="hm-section dp-wrap">
          <SectionHead
            eyebrow="WHAT YOU GET"
            title={
              <>
                Everything you need.
                <br />
                <span>One AI team.</span>
              </>
            }
          />
          <div className="hm-services">
            {services.map(({ Icon, title, text }, i) => (
              <article key={title} className="hm-service hm-reveal" style={delay(i % 3)}>
                <span className="hm-icon">
                  <Icon aria-hidden="true" />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="hm-section hm-band">
          <div className="dp-wrap">
            <SectionHead
              eyebrow="PLANS"
              title={
                <>
                  Simple plans.
                  <br />
                  <span>Built to grow with you.</span>
                </>
              }
              text="Pricing is being finalized. Here’s what each plan includes."
            />
            <div className="hm-plans">
              {plans.map(({ role, name, Icon, eyebrow, text, features }, i) => (
                <article
                  key={role}
                  className={`hm-plan hm-reveal ${role === "agency" ? "is-featured" : ""}`}
                  style={delay(i)}
                >
                  {role === "agency" && (
                    <span className="hm-plan-tag">BUILT FOR CLIENT WORK</span>
                  )}
                  <div className="hm-plan-top">
                    <span className="hm-icon">
                      <Icon aria-hidden="true" />
                    </span>
                    <div>
                      <span className="hm-plan-eyebrow">{eyebrow}</span>
                      <h3>{name}</h3>
                    </div>
                  </div>
                  <p>{text}</p>
                  <div className="dp-price hm-price">
                    Pricing to be announced
                    <span>Subscription details coming soon</span>
                  </div>
                  <ul>
                    {features.map((feature) => (
                      <li key={feature}>
                        <Check aria-hidden="true" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <ButtonLink
                    to={`/signup?plan=${role}`}
                    outline={role === "business"}
                  >
                    Explore {name} <Arrow />
                  </ButtonLink>
                </article>
              ))}
            </div>
            <p className="hm-note">
              Proposed plans · final inclusions and billing to be confirmed.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="hm-section dp-wrap hm-faq">
          <div className="hm-faq-head hm-reveal">
            <span className="hm-pill">FAQ</span>
            <h2>
              Questions?
              <br />
              <span>We’ve got answers.</span>
            </h2>
          </div>
          <div className="hm-faq-list hm-reveal">
            {faqs.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question}
                  <Plus aria-hidden="true" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="hm-cta-wrap dp-wrap">
          <div className="hm-cta hm-reveal">
            <span className="hm-pill">READY WHEN YOU ARE</span>
            <h2>
              Your next customers are
              <br />
              <span>one message away.</span>
            </h2>
            <Link
              className="hm-cta-input"
              to="/signup"
              aria-label="Start a conversation with Daemon"
            >
              <span>Tell Daemon what you want to grow…</span>
              <span className="hm-cta-send">
                <SendHorizontal aria-hidden="true" />
              </span>
            </Link>
            <div className="hm-cta-foot">
              <span>
                <Building2 aria-hidden="true" />
                For agencies & businesses
              </span>
              <span>
                <CheckCheck aria-hidden="true" />
                Nothing launches without your approval
              </span>
            </div>
          </div>
        </section>
      </main>
      <footer className="hm-footer dp-wrap">
        <div>
          <Logo />
          <p>One chat. Real growth.</p>
        </div>
        <nav aria-label="Footer navigation">
          <a href="#product">Product</a>
          <a href="#workspace">Workspace</a>
          <a href="#services">Services</a>
          <a href="#pricing">Pricing</a>
          <Link to="/login">Log in</Link>
        </nav>
        <span>Daemon · Graduation project · Local frontend</span>
      </footer>
    </PublicShell>
  );
}
