import { useEffect } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Ban,
  Building2,
  CalendarCheck,
  ChartNoAxesCombined,
  Check,
  CheckCheck,
  CircleCheck,
  ClipboardCheck,
  Compass,
  Lock,
  Megaphone,
  MessagesSquare,
  Palette,
  Play,
  Plus,
  ScanSearch,
  SendHorizontal,
  Store,
  Wallet,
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
import { WorkspaceReplay } from "../components/WorkspaceReplay";

/* Honest headline rotation: the flow, not an outcome we cannot control. */
const flowWords = [
  "Plan in chat.",
  "Approve first.",
  "Facebook + Instagram.",
  "You stay in control.",
];

/* Launch channels are Facebook and Instagram only. */
const channels = SOCIAL.filter(
  ({ name }) => name === "facebook" || name === "instagram",
);
const channelStrip = Array.from({ length: 6 }, () => channels).flat();

const steps = [
  {
    Icon: MessagesSquare,
    title: "Answer a few questions in chat",
    text: "What you sell, who it's for and where, your goal, and your monthly ceiling. No long form, and no brand file needed to start.",
  },
  {
    Icon: ClipboardCheck,
    title: "Check the assumptions & decision card",
    text: "Daemon shows what it assumed — edit anything — then one decision card with the plan and how the ceiling is split. Any example figures are not a price.",
  },
  {
    Icon: CheckCheck,
    title: "Approve posts, then ads separately",
    text: "You approve each post, copy and design together. Launching ads is its own approval, with its own limits, before any money is spent.",
  },
  {
    Icon: CalendarCheck,
    title: "Publish, evaluate, report",
    text: "Approved posts publish on Facebook and Instagram. We check in on day 5 and day 13, and you get an end-of-cycle report in your language.",
  },
];

const services = [
  {
    Icon: ScanSearch,
    title: "Market research",
    text: "Your market and competitors, from the information you share and what the team gathers.",
  },
  {
    Icon: Compass,
    title: "Campaign strategy",
    text: "A clear plan built around your goal, shown on the decision card before anything is made.",
  },
  {
    Icon: Megaphone,
    title: "Post copy",
    text: "Captions and ad copy in your brand's voice and your customers' language.",
  },
  {
    Icon: Palette,
    title: "Visual designs",
    text: "Designs ready for Facebook and Instagram. Video is extra work — priced and approved by you before we start, never silently included.",
  },
  {
    Icon: CalendarCheck,
    title: "Publishing",
    text: "Approved posts scheduled on Facebook and Instagram. Nothing goes live without your approval.",
  },
  {
    Icon: ChartNoAxesCombined,
    title: "Progress & reports",
    text: "Day-5 and day-13 check-ins and an end-of-cycle report. Platform numbers stay separate from your own feedback.",
  },
];

const limits = [
  {
    Icon: Ban,
    title: "No guaranteed sales",
    text: "Daemon plans, creates and publishes with your approval. It cannot promise sales, orders or any specific result.",
  },
  {
    Icon: Lock,
    title: "No access to your systems",
    text: "Daemon does not connect to your website, your messages or your purchases. It works on your Facebook and Instagram publishing accounts only.",
  },
  {
    Icon: Wallet,
    title: "You pay Meta directly",
    text: "Ad money stays in your own Meta account and is paid by you to Meta. Daemon never holds your ad money.",
  },
  {
    Icon: CircleCheck,
    title: "One monthly ceiling",
    text: "The ceiling you agree includes ads, management, production and tax. Pricing is to be announced, and any example figures are not a price.",
  },
];

const plans = [
  {
    role: "business",
    name: "Business",
    Icon: Store,
    eyebrow: "FOR YOUR BUSINESS",
    text: "Start here: one brand, planned in chat, approved by you before anything publishes.",
    priceNote:
      "One monthly ceiling including ads, management, production and tax. Example figures are not a price.",
    features: [
      "Your own brand folder",
      "Chat intake, assumptions & decision card",
      "Approve each post; ads approved separately",
      "Day-5 / day-13 check-ins and end-of-cycle report",
    ],
    cta: "Start as a business",
  },
  {
    role: "agency",
    name: "Agency",
    Icon: Building2,
    eyebrow: "COMING LATER",
    text: "For discovery only for now: a layer to help small agencies and freelancers serve more clients with the same team.",
    priceNote: "Coming later — not open for signup yet.",
    features: [
      "A separate service account per brand — planned",
      "A subscription for the multi-client layer — planned",
      "Each client's ad money stays in their own Meta account",
      "Business signup is open first",
    ],
    cta: "Read the agency note",
  },
] as const;

const faqs = [
  [
    "Is Daemon for businesses or agencies?",
    "Businesses first. You sign up as a business and open your own brand folder. An agency layer — to help small agencies and freelancers serve more clients with the same team — is coming later and is not open for signup yet.",
  ],
  [
    "What happens after I sign up?",
    "Daemon asks a few questions in chat: what you sell, who it's for and where, your goal, and your monthly ceiling. You check its assumptions and a decision card, approve each post, and approve ad launch separately. Approved posts publish on Facebook and Instagram, with check-ins on day 5 and day 13 and a report at the end of the cycle.",
  ],
  [
    "Does anything go live without my approval?",
    "No. You approve each post before it publishes, and launching ads needs a separate approval with its own limits. Publishing is simulated in this demo.",
  ],
  [
    "Which channels does Daemon cover?",
    "Facebook and Instagram at launch. Other channels are not part of the service yet.",
  ],
  [
    "Who holds the ad money, and what does the ceiling include?",
    "You pay Meta directly from your own account; Daemon never holds your ad money. The monthly ceiling you agree is all-inclusive: ads, management, production and tax. Pricing is to be announced, and any example figures you see are not a price.",
  ],
  [
    "Is video included?",
    "No. Video is extra work: it is priced and approved by you before we start. Visual designs for posts are part of the plan.",
  ],
  [
    "Do you guarantee sales?",
    "No. Daemon cannot guarantee sales or any specific result, and it has no access to your website, messages or purchases to measure them.",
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
              AI MARKETING SERVICE · BUILT FOR EGYPT
            </div>
            <h1 id="hero-heading">
              <span className="sr-only">Daemon Agent. Plan in chat, approve first.</span>
              <span aria-hidden="true">
                Daemon Agent.
                <br />
                <TypedWords words={flowWords} />
              </span>
            </h1>
            <p>
              Answer a few questions in chat. Daemon drafts a plan and posts
              for Facebook and Instagram, shows its assumptions, and waits:
              you approve each post — and approve ad launch separately —
              before anything publishes or spends.
            </p>
            <div className="dp-action-row">
              <ButtonLink to="/signup">
                Start with your business <Arrow />
              </ButtonLink>
              <a className="dp-button dp-outline" href="#workspace">
                See the sample flow <Play />
              </a>
            </div>
            <div className="dp-hero-foot">
              <span>
                <Store />
                For businesses in Egypt
              </span>
              <span>
                <CheckCheck />
                Nothing publishes without your approval
              </span>
            </div>
          </div>
          <HeroChat />
        </section>

        {/* Channels: Facebook and Instagram only at launch */}
        <section className="hm-channels" aria-label="Channels Daemon covers">
          <p className="dp-wrap">
            Facebook and Instagram — the launch channels, and the only ones
            for now
          </p>
          <div className="hm-marquee">
            <ul className="hm-track">
              {channelStrip.map(({ name, label, bg, glyph }, i) => (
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

        {/* What happens next */}
        <section id="product" className="hm-section dp-wrap">
          <SectionHead
            eyebrow="WHAT HAPPENS NEXT"
            title={
              <>
                Four steps.
                <br />
                <span>In plain sight.</span>
              </>
            }
            text="This is a demo of the planned flow. Here is exactly what happens after signup — no surprises, and no promises we cannot keep."
          />
          <ol
            className="hm-steps"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            }}
          >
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
              eyebrow="INSIDE DAEMON · SAMPLE BUSINESS"
              title={
                <>
                  See each post
                  <br />
                  <span>before you approve it.</span>
                </>
              }
              text="A labelled sample business, replaying the planned flow: one request in the chat, the plan updates, and approval stays with the owner."
            />
            <WorkspaceReplay />
          </div>
        </section>

        {/* Services */}
        <section id="services" className="hm-section dp-wrap">
          <SectionHead
            eyebrow="WHAT YOU GET"
            title={
              <>
                What's included.
                <br />
                <span>And what's extra.</span>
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

        {/* Honest limits */}
        <section className="hm-section dp-wrap">
          <SectionHead
            eyebrow="HONEST LIMITS"
            title={
              <>
                What we
                <br />
                <span>don't promise.</span>
              </>
            }
          />
          <div
            className="hm-services"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            }}
          >
            {limits.map(({ Icon, title, text }, i) => (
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
                  Business first.
                  <br />
                  <span>Agency later.</span>
                </>
              }
              text="Pricing is to be announced. Final prices are set after the service is finished and measured — any example figures are not a price."
            />
            <div className="hm-plans">
              {plans.map(
                ({ role, name, Icon, eyebrow, text, priceNote, features, cta }, i) => (
                  <article
                    key={role}
                    className={`hm-plan hm-reveal ${role === "business" ? "is-featured" : ""}`}
                    style={delay(i)}
                  >
                    <span className="hm-plan-tag">
                      {role === "business" ? "START HERE" : "COMING LATER"}
                    </span>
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
                      <span>{priceNote}</span>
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
                      outline={role === "agency"}
                    >
                      {cta} <Arrow />
                    </ButtonLink>
                  </article>
                ),
              )}
            </div>
            <p className="hm-note">
              Proposed plans · final inclusions and billing to be confirmed.
              The agency layer is for discovery only until it opens.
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
              <span>Plain answers.</span>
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
              Start with
              <br />
              <span>a few questions.</span>
            </h2>
            <Link
              className="hm-cta-input"
              to="/signup"
              aria-label="Start a conversation with Daemon"
            >
              <span>Tell Daemon what you sell…</span>
              <span className="hm-cta-send">
                <SendHorizontal aria-hidden="true" />
              </span>
            </Link>
            <div className="hm-cta-foot">
              <span>
                <Store aria-hidden="true" />
                Business signup is open first
              </span>
              <span>
                <CheckCheck aria-hidden="true" />
                Nothing publishes without your approval
              </span>
            </div>
          </div>
        </section>
      </main>
      <footer className="hm-footer dp-wrap">
        <div>
          <Logo />
          <p>Plan in chat. Approve before publishing.</p>
        </div>
        <nav aria-label="Footer navigation">
          <a href="#product">Product</a>
          <a href="#workspace">Workspace</a>
          <a href="#services">Services</a>
          <a href="#pricing">Pricing</a>
          <Link to="/login">Log in</Link>
        </nav>
        <span>Daemon · Graduation project · Demo of the planned flow</span>
      </footer>
    </PublicShell>
  );
}
