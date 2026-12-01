"use client";

import { Leaf, Zap } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/format";
import { ImpactCards, useImpact } from "./ImpactStrip";

export function ImpactDashboard() {
  const { data, error, retry } = useImpact();
  return (
    <div className="gd-section">
      {error ? (
        <Notice tone="danger" role="alert">{error} <button type="button" className="gd-row-btn" onClick={retry}>Retry</button></Notice>
      ) : data ? (
        <>
          <ImpactCards data={data} />
          <p className="gd-hint">Last updated {formatDate(data.updated_at, true)}. Figures cover estimates run on this platform — modelled systems, not verified installations.</p>
        </>
      ) : (
        <div className="gd-grid-4" aria-busy="true">{[0, 1, 2, 3].map((i) => <Skeleton key={i} h={130} />)}</div>
      )}
      <div className="gd-grid-2">
        <GlassPanel solid>
          <article className="gd-info-card">
            <span className="gd-sdg-badge" style={{ background: "#b8860b" }} aria-hidden="true">7</span>
            <h2 className="gd-h2" style={{ fontSize: 20 }}><Zap aria-hidden="true" className="gd-inline-icon" />SDG 7 · Affordable and Clean Energy</h2>
            <p>Rooftop solar widens access to affordable, reliable and modern energy. This platform helps households judge whether an installation makes financial sense, and tallies the modelled capacity and clean electricity of the estimates people run.</p>
          </article>
        </GlassPanel>
        <GlassPanel solid>
          <article className="gd-info-card">
            <span className="gd-sdg-badge" style={{ background: "#3f7e44" }} aria-hidden="true">13</span>
            <h2 className="gd-h2" style={{ fontSize: 20 }}><Leaf aria-hidden="true" className="gd-inline-icon" />SDG 13 · Climate Action</h2>
            <p>Every kWh of rooftop generation displaces grid electricity. CO₂ avoided is calculated by the engine from generation and its grid emission factor, whose verification status is published on the methodology page.</p>
          </article>
        </GlassPanel>
      </div>
    </div>
  );
}
