import { useEffect, useState } from "react";
import { ArrowUpRight, Ellipsis } from "lucide-react";
import {
  creativeValue,
  directionFor,
  IMAGE_STYLES,
  projectStatus,
} from "../data/workspace";
import type {
  CreativeArtifact,
  Project,
} from "../data/workspace";
import { StatusBadge } from "./ui";

export type PreviewFormat = "feed" | "story" | "reel";

/** One brand initial (e.g. "N"), never two-letter initials like "NO". */
function brandInitial(name: string): string {
  return name.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? "•";
}

/** Optional per-post fields the data model may grow; read defensively. */
function approvalExtra(
  project: Project,
  key: "roundsLeft" | "scheduledAt",
): string | undefined {
  for (const item of project.approvals) {
    const value = (item as unknown as Record<string, unknown>)[key];
    if (key === "roundsLeft" && typeof value === "number")
      return `${value} of 2 revision rounds left`;
    if (key === "scheduledAt" && typeof value === "string" && value) {
      const date = new Date(value);
      return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString("en-GB", {
            day: "numeric",
            month: "short",
            hour: "numeric",
            minute: "2-digit",
          });
    }
  }
  return undefined;
}

function VersionCompare({
  project,
  onSelect,
}: {
  project: Project;
  onSelect: (artifact: CreativeArtifact, id: string) => void;
}) {
  const artifacts: CreativeArtifact[] = ["headline", "body", "image"];
  const labels: Record<CreativeArtifact, string> = {
    headline: "Headline (exact text)",
    body: "Caption (exact text)",
    image: "Visual",
  };
  return (
    <section className="dc-versions" aria-label="Version comparison">
      <h3>Compare versions</h3>
      <p className="dc-muted">
        Pick the version you want everywhere — preview, map and approvals.
        Switching version sends the post back for review: approval resets, so
        you always approve the exact text that gets scheduled.
      </p>
      <div className="dc-versions-grid">
        {artifacts.map((artifact) => (
          <div key={artifact}>
            <h4>{labels[artifact]}</h4>
            <ul>
              {project.creative.versions[artifact].map((version) => (
                <li
                  key={version.id}
                  className={
                    project.creative.selected[artifact] === version.id
                      ? "is-selected"
                      : undefined
                  }
                >
                  <button
                    onClick={() => onSelect(artifact, version.id)}
                    aria-pressed={
                      project.creative.selected[artifact] === version.id
                    }
                  >
                    <span className="dc-version-tag">
                      {String.fromCharCode(65 + (version.version - 1) % 26)} · v
                      {version.version} · {version.source}
                    </span>
                    <span className="dc-version-value">
                      {version.value.replace(/\n/g, " ")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export function CampaignPreview({
  project,
  format,
  setFormat,
  discuss,
  openMap,
  onEdit,
  onRegenerate,
  onSelectVersion,
}: {
  project: Project;
  format: PreviewFormat;
  setFormat: (format: PreviewFormat) => void;
  discuss: (text: string) => void;
  openMap: () => void;
  onEdit: (artifact: CreativeArtifact, value: string) => void;
  onRegenerate: (artifact: CreativeArtifact) => void;
  onSelectVersion: (artifact: CreativeArtifact, id: string) => void;
}) {
  const [shot, setShot] = useState(0);
  const [showVersions, setShowVersions] = useState(false);
  const selected = {
    headline: creativeValue(project, "headline"),
    body: creativeValue(project, "body"),
    image: creativeValue(project, "image"),
  };
  const [drafts, setDrafts] = useState({
    headline: selected.headline,
    body: selected.body,
  });
  useEffect(() => {
    setDrafts({ headline: selected.headline, body: selected.body });
  }, [selected.headline, selected.body, project.id]);

  const actualFormat =
    !project.plan.reel && format === "reel" ? "feed" : format;
  const reel = actualFormat === "reel";
  const english = project.plan.language === "English";
  const initial = brandInitial(project.name);
  const style = IMAGE_STYLES.includes(selected.image as (typeof IMAGE_STYLES)[number])
    ? selected.image
    : IMAGE_STYLES[0];
  const dirty =
    drafts.headline !== selected.headline || drafts.body !== selected.body;
  const roundsLeft = approvalExtra(project, "roundsLeft");
  const scheduledAt = approvalExtra(project, "scheduledAt");

  const editRow = (
    artifact: "headline" | "body",
    label: string,
    rows: number,
  ) => (
    <label className="dc-editor-field">
      <span>{label}</span>
      <textarea
        rows={rows}
        aria-label={label}
        dir={directionFor(project.plan.language)}
        lang={english ? "en" : "ar"}
        value={drafts[artifact]}
        onChange={(event) =>
          setDrafts((current) => ({
            ...current,
            [artifact]: event.target.value,
          }))
        }
        onBlur={() => onEdit(artifact, drafts[artifact])}
      />
      <button onClick={() => onRegenerate(artifact)}>
        Regenerate {artifact}
      </button>
    </label>
  );

  return (
    <section className="dc-screen preview-screen" aria-label="Post preview">
      <div className="dc-preview-area">
        <div className="dc-preview-heading">
          <span className="dc-kicker">
            {reel ? "REEL STORYBOARD — EXTRA WORK" : "FACEBOOK + INSTAGRAM POST"}
          </span>
          <h2>See exactly what your audience will see.</h2>
        </div>
        <div className="dc-format" role="group" aria-label="Creative format">
          {(["feed", "story", ...(project.plan.reel ? ["reel"] : [])] as PreviewFormat[]).map(
            (item) => (
              <button
                key={item}
                aria-pressed={actualFormat === item}
                onClick={() => setFormat(item)}
              >
                {item === "feed"
                  ? "Facebook + Instagram feed"
                  : item === "story"
                    ? "Facebook + Instagram story"
                    : "Reel (extra work)"}
              </button>
            ),
          )}
        </div>
        <div className="dc-social">
          <div className="dc-social-head">
            <span aria-hidden="true">{initial}</span>
            <div>
              {project.name}
              <small>
                Facebook + Instagram · Concept preview — not scheduled yet
              </small>
            </div>
            <Ellipsis aria-hidden="true" />
          </div>
          <div
            className={`dc-ad dc-ad-${style} ${reel ? "dc-reel-art" : ""}`}
            dir="ltr"
            style={{ aspectRatio: actualFormat === "feed" ? "1" : "9 / 16" }}
          >
            <span className="dc-ad-brand">
              <bdi>{project.name.toUpperCase()}</bdi>
            </span>
            {/* The edited headline, exactly as written — Arabic included. */}
            <div
              className="dc-ad-title"
              dir={directionFor(project.plan.language)}
              lang={english ? "en" : "ar"}
              style={{ whiteSpace: "pre-wrap" }}
            >
              {drafts.headline}
            </div>
            <div
              className="brand-creative"
              role="img"
              aria-label={`${project.name} illustrative brand graphic`}
            >
              <div aria-hidden="true">{initial}</div>
            </div>
            <span className="dc-ad-foot">
              {reel
                ? `${["HOOK", "PRODUCT", "INVITATION"][shot]} · ${shot * 5}–${shot * 5 + 5}s`
                : "FACEBOOK + INSTAGRAM"}
            </span>
          </div>
          <div className="dc-social-cta">
            {english ? (
              "Learn more"
            ) : (
              <span dir="rtl" lang="ar">
                اعرف أكتر
              </span>
            )}
            <ArrowUpRight />
          </div>
          {/* The edited caption, exactly as written. */}
          <div
            className="dc-caption"
            dir={directionFor(project.plan.language)}
            lang={english ? "en" : "ar"}
            style={{ whiteSpace: "pre-wrap" }}
          >
            {drafts.body}
          </div>
        </div>
        {reel && (
          <div className="dc-reel-strip">
            <span>15s reel · three-scene storyboard · extra work</span>
            <div>
              {["0–5s · Hook", "5–10s · Product", "10–15s · Invite"].map(
                (text, index) => (
                  <button
                    key={text}
                    aria-pressed={shot === index}
                    onClick={() => setShot(index)}
                  >
                    {text}
                  </button>
                ),
              )}
            </div>
          </div>
        )}
      </div>
      <aside className="dc-preview-detail">
        <span className="dc-kicker">ASSET DETAILS</span>
        <h2>
          {reel
            ? "Reel storyboard — extra work"
            : `Post / Facebook + Instagram ${actualFormat === "feed" ? "feed" : "story"}`}
        </h2>
        <p>
          Edit any field below and the preview updates as you type, showing
          your exact text. Every save creates a new version you can compare
          and switch back to.
        </p>
        <div className="dc-note">
          <strong>Editing resets approval</strong>
          <p>
            Any saved edit sends this post back for review, so what you
            approve is exactly what gets scheduled.{" "}
            <span dir="rtl" lang="ar">
              أي تعديل بيرجع البوست للمراجعة، عشان اللي توافق عليه هو اللي
              يتنشر بالظبط.
            </span>
          </p>
          {dirty && (
            <p className="dc-muted">
              You have an unsaved edit — leave the field to save it. Saving
              resets this post's approval.
            </p>
          )}
        </div>
        {reel ? (
          <div className="dc-note">
            <strong>Extra work: priced and approved first</strong>
            <p>
              A reel is extra work. It is priced and approved by you first,
              separately, before any work starts.{" "}
              <span dir="rtl" lang="ar">
                الريل شغل إضافي، بيتم تسعيره واعتماده منك الأول.
              </span>
            </p>
          </div>
        ) : (
          !project.plan.reel && (
            <div className="dc-note">
              <strong>Want a reel?</strong>
              <p>
                A reel is extra work — priced and approved first, before any
                work starts.
              </p>
              <button
                className="dc-secondary"
                onClick={() =>
                  discuss(
                    "Please price a reel as extra work for my approval first: ",
                  )
                }
              >
                Ask for a reel price
              </button>
            </div>
          )
        )}
        {editRow("headline", "Headline (exact text)", 2)}
        {editRow("body", "Caption (exact text)", 3)}
        <label className="dc-editor-field">
          <span>Visual style</span>
          <select
            aria-label="Visual style"
            value={style}
            onChange={(event) => onEdit("image", event.target.value)}
          >
            {IMAGE_STYLES.map((item, index) => (
              <option key={item} value={item}>
                Style {String.fromCharCode(65 + index)}
              </option>
            ))}
          </select>
          <button onClick={() => onRegenerate("image")}>Regenerate visual</button>
        </label>
        <button
          className="dc-secondary"
          onClick={() => setShowVersions((value) => !value)}
          aria-expanded={showVersions}
        >
          {showVersions ? "Hide versions" : "Compare versions"}
        </button>
        {showVersions && (
          <VersionCompare project={project} onSelect={onSelectVersion} />
        )}
        <dl>
          <dt>Placement</dt>
          <dd>
            {reel
              ? "Facebook + Instagram reel · 9:16 · 15s"
              : actualFormat === "story"
                ? "Facebook + Instagram story · 9:16"
                : "Facebook + Instagram feed · 1:1"}
          </dd>
          <dt>Caption language</dt>
          <dd>{project.plan.language}</dd>
          <dt>Version</dt>
          <dd>Current shared plan · v{project.plan.version}</dd>
          {roundsLeft && (
            <>
              <dt>Revision rounds</dt>
              <dd>{roundsLeft}</dd>
            </>
          )}
          {scheduledAt && (
            <>
              <dt>Scheduled for</dt>
              <dd>{scheduledAt}</dd>
            </>
          )}
          <dt>Decision status</dt>
          <dd>
            <StatusBadge status={projectStatus(project)} />
          </dd>
        </dl>
        <div className="dc-note">
          <strong>Connected to your plan</strong>
          <p>
            This post belongs to {project.campaign}. Approving it schedules
            the post only — ads launch separately, from the ad-launch card,
            with their own approval.
          </p>
        </div>
        <button
          className="dc-secondary"
          onClick={() =>
            discuss(
              `Please propose a change to the ${reel ? "reel storyboard" : "post"} for my approval first: `,
            )
          }
        >
          Discuss creative changes
        </button>
        <button className="dc-secondary" onClick={openMap}>
          Back to campaign map
        </button>
      </aside>
    </section>
  );
}
