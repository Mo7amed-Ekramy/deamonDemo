import { Suspense } from "react";
import type { ReactNode } from "react";
import { campaignCardPositions } from "../data/workspace";
import { Skeleton } from "./ui";

function CampaignMapSkeleton({ reel }: { reel: boolean }) {
  const cards = Object.keys(campaignCardPositions).filter(
    (id) => id !== "reel" || reel,
  );
  return (
    <div className="campaign-canvas canvas-skeleton" role="status">
      <div className="canvas-skeleton-cards" aria-hidden="true">
        {cards.map((id) => (
          <div className="canvas-skeleton-card" key={id} style={{ gridArea: id }}>
            <Skeleton />
            <Skeleton />
            <Skeleton />
          </div>
        ))}
      </div>
      <span className="canvas-skeleton-status">Loading campaign map…</span>
    </div>
  );
}

export function CampaignMapFrame({
  children,
  reel,
}: {
  children: ReactNode;
  reel: boolean;
}) {
  return (
    <section
      className="dc-screen map-screen canvas-map"
      aria-label="Shared campaign map"
    >
      <div className="canvas-heading">
        <span>CAMPAIGN WORKSPACE</span>
        <h2>Everything, connected.</h2>
      </div>
      <Suspense fallback={<CampaignMapSkeleton reel={reel} />}>
        {children}
      </Suspense>
    </section>
  );
}
