import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  CircleCheck,
  Eye,
  EyeOff,
  Mail,
  Store,
} from "lucide-react";
import {
  Arrow,
  ButtonLink,
  Logo,
  PublicShell,
  ThemeToggle,
} from "../components/ui";
import { useWorkspace } from "../state/WorkspaceProvider";
import { createProject } from "../data/workspace";

function PasswordField({
  id,
  label,
  auto = "new-password",
}: {
  id: string;
  label: string;
  auto?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <label className="dp-field" htmlFor={id}>
      {label}
      <span className="dp-password">
        <input
          id={id}
          name={id}
          type={show ? "text" : "password"}
          autoComplete={auto}
          minLength={8}
          maxLength={100}
          placeholder={
            auto === "current-password"
              ? "Enter your password"
              : "At least 8 characters"
          }
          required
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={`${show ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-controls={id}
          title={`${show ? "Hide" : "Show"} ${label.toLowerCase()}`}
        >
          {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </span>
    </label>
  );
}
function EmailField() {
  return (
    <label className="dp-field" htmlFor="email">
      Email address
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        maxLength={150}
        placeholder="you@company.com"
        required
      />
    </label>
  );
}

export function AuthPage({ mode }: { mode: string }) {
  const [params] = useSearchParams();
  /*
   * Business first: signup always goes straight to the business form.
   * The agency layer is coming later, so an agency plan link only adds a
   * note — it never opens an agency signup.
   */
  const agencyPlan = params.get("plan") === "agency";
  const [stage, setStage] = useState("form");
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [brandFolder, setBrandFolder] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const { update } = useWorkspace();
  const signup = mode === "signup",
    forgot = mode === "forgot-password",
    reset = mode === "reset-password";
  const title = signup
    ? "Set up your business."
    : forgot
      ? "Forgot your password?"
      : reset
        ? "Set a new password."
        : "Welcome back.";
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    if ((signup || reset) && fields.get("password") !== fields.get("confirm")) {
      setError("The passwords don’t match. Please try again.");
      return;
    }
    const organization = String(fields.get("organization") || "").trim();
    if (signup && !organization) {
      setError("Please enter your business name.");
      return;
    }
    setError("");
    // Passwords remain in this form only. There is no authentication endpoint in this frontend.
    if (forgot) {
      setEmail(String(fields.get("email")));
      setStage("sent");
      return;
    }
    if (signup) {
      /*
       * Open the owner's own brand folder in the demo workspace, named
       * after their business and selected, instead of landing them in a
       * sample project. No real account is created.
       */
      const project = createProject(organization, "", "Egyptian Arabic");
      update((data) => ({
        ...data,
        accountType: "business",
        displayName: organization,
        projects: [project, ...data.projects],
        selectedProject: project.id,
      }));
      setBrandFolder({ id: project.id, name: organization });
    }
    e.currentTarget.reset();
    setStage("success");
  }
  return (
    <PublicShell>
      <header className="dp-auth-nav dp-wrap">
        <Logo />
        <div className="auth-header-actions">
          <ThemeToggle />
          <Link className="dp-text-button" to="/">
            <ArrowLeft />
            Back to home
          </Link>
        </div>
      </header>
      <main
        id="main-content"
        className={`dp-auth-layout dp-wrap ${signup ? "is-opening" : ""}`}
      >
        <aside className="dp-auth-story">
          <span className="dp-eyebrow">
            {signup ? "FOR YOUR BUSINESS" : "YOUR BRAND FOLDER"}
          </span>
          {signup ? (
            <h2>
              Your brand.
              <br />
              Your plan.
              <br />
              <span>You approve it.</span>
            </h2>
          ) : (
            <h2>
              Your plan,
              <br />
              your posts,
              <br />
              <span>your approval.</span>
            </h2>
          )}
          <p>
            {signup
              ? "Daemon asks what you sell, who it's for, your goal and your monthly ceiling — then shows its assumptions before drafting anything."
              : "Your brand folder, campaign plan and approvals are where you left them."}
          </p>
          <div className="dp-auth-story-card">
            <span className="dp-agent-avatar">d.</span>
            <div>
              <strong>
                Nothing publishes
                <br />
                without your approval.
              </strong>
              <p>Posts first. Ad launch is a separate approval.</p>
              <div className="dp-story-dots">
                {["Questions", "Assumptions", "Approve", "Report"].map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </div>
            </div>
          </div>
          <span className="dp-auth-story-foot">
            FACEBOOK + INSTAGRAM · YOU APPROVE BEFORE PUBLISHING
          </span>
        </aside>
        <div className="dp-auth-form-wrap">
          <div className="dp-auth-content">
            {stage === "sent" ? (
              <>
                <span className="dp-success-icon">
                  <Mail />
                </span>
                <span className="dp-eyebrow">PASSWORD RESET</span>
                <h1>Check your inbox.</h1>
                <p>
                  A reset link would be sent to your address. This local preview
                  does not send email.
                </p>
                <p className="dp-mail-preview">{email}</p>
                <div className="dp-auth-actions">
                  <ButtonLink to="/reset-password">
                    Preview the reset link <Arrow />
                  </ButtonLink>
                  <button
                    className="dp-button dp-outline"
                    onClick={() => {
                      setStage("form");
                      setEmail("");
                    }}
                  >
                    Use another email
                  </button>
                </div>
                <div className="dp-auth-switch">
                  <Link to="/login">Back to log in</Link>
                </div>
              </>
            ) : stage === "success" ? (
              <>
                <span className="dp-success-icon">
                  <CircleCheck />
                </span>
                <span className="dp-eyebrow">
                  {signup ? "YOUR BRAND FOLDER" : "DEMO PREVIEW"}
                </span>
                <h1>
                  {reset
                    ? "You’re all set."
                    : signup
                      ? "Your brand folder is ready."
                      : "Welcome back."}
                </h1>
                <p>
                  {reset
                    ? "Password reset preview complete. No account has been changed."
                    : signup
                      ? `Demo only: no account was created. We opened a local brand folder for ${brandFolder?.name ?? "your business"} in this demo workspace, so you can see the flow in your own folder — not a sample one.`
                      : "Sign-in preview complete. No account was signed in; explore the demo workspace next."}
                </p>
                <div className="dp-auth-actions">
                  <ButtonLink
                    to={
                      reset
                        ? "/login"
                        : signup && brandFolder
                          ? `/app/projects/${brandFolder.id}`
                          : "/app"
                    }
                  >
                    {reset
                      ? "Back to log in"
                      : signup
                        ? `Open ${brandFolder?.name ?? "your brand folder"}`
                        : "Open demo workspace"}{" "}
                    <Arrow />
                  </ButtonLink>
                  <ButtonLink to="/" outline>
                    Back to home
                  </ButtonLink>
                </div>
              </>
            ) : (
              <>
                <span className="dp-eyebrow">
                  {signup
                    ? "BUSINESS SIGNUP"
                    : forgot
                      ? "LET’S GET YOU BACK IN"
                      : reset
                        ? "A FRESH START"
                        : "LOG IN"}
                </span>
                <h1>{title}</h1>
                <p>
                  {signup
                    ? "Tell us your business name. Next, Daemon asks what you sell, who it's for, your goal and your monthly ceiling — in chat."
                    : forgot
                      ? "Enter the email address linked to your account to start the reset flow."
                      : reset
                        ? "Choose a new password to continue to your account."
                        : "Your brand folder, campaign plan and approvals are waiting for you."}
                </p>
                {signup && (
                  <>
                    <div className="dp-role-chosen">
                      <span className="dp-role-chosen-icon">
                        <Store aria-hidden="true" />
                      </span>
                      <span className="dp-role-chosen-text">
                        <small>Signing up as</small>
                        <strong>Business — your own brand</strong>
                      </span>
                    </div>
                    {agencyPlan ? (
                      <div className="dp-plan-choice">
                        <Building2 aria-hidden="true" /> Agency accounts are
                        coming later — designed to help small agencies and
                        freelancers serve more clients with the same team. For
                        now, signup is for a business, so this form opens your
                        own brand folder in the demo.
                      </div>
                    ) : (
                      params.has("plan") && (
                        <div className="dp-plan-choice">
                          Business plan · Pricing to be announced · One monthly
                          ceiling including ads, management, production and tax
                        </div>
                      )
                    )}
                  </>
                )}
                <form className="dp-form" onSubmit={submit}>
                  {signup && (
                    <label className="dp-field" htmlFor="organization">
                      Business name
                      <input
                        id="organization"
                        name="organization"
                        autoComplete="organization"
                        maxLength={80}
                        required
                        placeholder="Your business"
                      />
                    </label>
                  )}
                  {!reset && <EmailField />}
                  {!forgot && (
                    <PasswordField
                      id="password"
                      label={reset ? "New password" : "Password"}
                      auto={
                        signup || reset ? "new-password" : "current-password"
                      }
                    />
                  )}
                  {(signup || reset) && (
                    <PasswordField id="confirm" label="Confirm password" />
                  )}
                  {!signup && !forgot && !reset && (
                    <div className="dp-form-meta">
                      <Link to="/forgot-password">Forgot password?</Link>
                    </div>
                  )}
                  {error && (
                    <p className="dp-form-error" role="alert">
                      {error}
                    </p>
                  )}
                  <button type="submit" className="dp-button dp-primary">
                    {signup
                      ? "Create my brand folder"
                      : forgot
                        ? "Send reset link"
                        : reset
                          ? "Reset password"
                          : "Log in"}
                    <Arrow />
                  </button>
                </form>
                {signup && (
                  <p className="dp-auth-helper">
                    Demo setup only. No account or paid subscription is created;
                    the brand folder lives in this demo workspace.
                  </p>
                )}
                <div className="dp-auth-switch">
                  {signup ? (
                    <>
                      Already have an account? <Link to="/login">Log in</Link>
                    </>
                  ) : forgot || reset ? (
                    <Link to="/login">Back to log in</Link>
                  ) : (
                    <>
                      New to Daemon? <Link to="/signup">Create an account</Link>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </PublicShell>
  );
}
