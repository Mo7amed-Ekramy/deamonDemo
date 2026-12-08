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

function VersionCompare({
  project,
  onSelect,
}: {
  project: Project;
  onSelect: (artifact: CreativeArtifact, id: string) => void;
}) {
  const artifacts: CreativeArtifact[] = ["headline", "body", "image"];
  return (
    <section className="dc-versions" aria-label="Version comparison">
      <h3>Compare versions</h3>
      <p className="dc-muted">
        Pick the version you want everywhere — preview, map and approvals.
      </p>
      <div className="dc-versions-grid">
        {artifacts.map((artifact) => (
          <div key={artifact}>
            <h4>{artifact === "image" ? "Visual" : `Ad ${artifact}`}</h4>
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
  const coffee = project.id === "morrow-coffee";
  const style = IMAGE_STYLES.includes(selected.image as (typeof IMAGE_STYLES)[number])
    ? selected.image
    : IMAGE_STYLES[0];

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
    <section className="dc-screen preview-screen" aria-label="Advertisement preview">
      <div className="dc-preview-area">
        <div className="dc-preview-heading">
          <span className="dc-kicker">
            {reel ? "REEL STORYBOARD" : "VISUAL CONCEPT"}
          </span>
          <h2>See what your audience will see.</h2>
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
                  ? "Instagram feed"
                  : item === "story"
                    ? "Story"
                    : "Product reel"}
              </button>
            ),
          )}
        </div>
        <div className="dc-social">
          <div className="dc-social-head">
            <span>{project.name.charAt(0)}</span>
            <div>
              {project.name.toLowerCase().replace(/\s/g, ".")}
              <small>Sponsored · Concept preview</small>
            </div>
            <Ellipsis aria-hidden="true" />
          </div>
          <div
            className={`dc-ad dc-ad-${style} ${reel ? "dc-reel-art" : ""}`}
            dir="ltr"
            style={{ aspectRatio: actualFormat === "feed" ? "1" : "9 / 16" }}
          >
            <span className="dc-ad-brand">
              <bdi>{project.name.toUpperCase()}</bdi> /{" "}
              {coffee ? "COFFEE & COMPANY" : "YOUR NEXT CHAPTER"}
            </span>
            <div className="dc-ad-title">
              {reel
                ? [
                    "Your day.\nA little too fast.",
                    "A little pause.\nA little autumn.",
                    `Your next chapter.\nStarts at ${project.name}.`,
                  ][shot]
                : drafts.headline}
            </div>
            {coffee ? (
              <div
                className="dc-cup-scene"
                role="img"
                aria-label="Illustrated Morrow takeaway coffee cup"
              >
                <div className="dc-shadow" />
                <div className="dc-cup">
                  <span>MORROW</span>
                  <small>YOUR DAILY LITTLE RITUAL</small>
                </div>
                <div className="dc-lid" />
                <div className="dc-leaf dc-leaf-one" />
                <div className="dc-leaf dc-leaf-two" />
              </div>
            ) : (
              <div
                className="brand-creative"
                role="img"
                aria-label={`${project.name} illustrative brand graphic`}
              >
                <div>{project.name.slice(0, 2).toUpperCase()}</div>
              </div>
            )}
            <span className="dc-ad-foot">
              {reel
                ? `${["HOOK", "PRODUCT", "INVITATION"][shot]} · ${shot * 5}–${shot * 5 + 5}s`
                : "YOUR NEXT FAVOURITE DISCOVERY."}
            </span>
          </div>
          <div className="dc-social-cta">
            {coffee ? "Explore the autumn menu" : "Explore the collection"}
            <ArrowUpRight />
          </div>
          <div
            className="dc-caption"
            dir={directionFor(project.plan.language)}
            lang={english ? "en" : "ar"}
          >
            {reel
              ? [
                  "A busy day? Make a little room for yourself.",
                  "A small pause. A fresh seasonal favourite.",
                  `Discover something new with ${project.name}.`,
                ][shot]
              : drafts.body}
          </div>
        </div>
        {reel && (
          <div className="dc-reel-strip">
            <span>15s reel · three-scene storyboard</span>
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
            ? "Product reel / Storyboard"
            : `${coffee ? "Autumn ritual" : "Brand campaign"} / ${actualFormat === "feed" ? "Feed" : "Story"}`}
        </h2>
        <p>
          Edit any field below and the preview updates as you type. Every save
          creates a new version you can compare and switch back to.
        </p>
        {editRow("headline", "Headline", 2)}
        {editRow("body", "Caption", 3)}
        <label className="dc-editor-field">
          <span>Visual style</span>
          <select
            aria-label="Visual style"
            value={style}
            onChange={(event) => onEdit("image", event.target.value)}
          >
            {IMAGE_STYLES.map((item) => (
              <option key={item} value={item}>
                {item === "cup-autumn"
                  ? "Autumn cup"
                  : item === "cup-sunset"
                    ? "Golden hour"
                    : "Evening blue"}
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
              ? "Instagram reel · 9:16 · 15s"
              : actualFormat === "story"
                ? "Instagram story · 9:16"
                : "Instagram feed · 1:1"}
          </dd>
          <dt>Caption language</dt>
          <dd>{project.plan.language}</dd>
          <dt>Version</dt>
          <dd>Current shared plan · v{project.plan.version}</dd>
          <dt>Decision status</dt>
          <dd>
            <StatusBadge status={projectStatus(project)} />
          </dd>
        </dl>
        <div className="dc-note">
          <strong>Connected to your plan</strong>
          <p>This creative belongs to {project.campaign}.</p>
        </div>
        <button
          className="dc-secondary"
          onClick={() =>
            discuss(`Please revise the ${reel ? "product reel" : "visual concept"}: `)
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
