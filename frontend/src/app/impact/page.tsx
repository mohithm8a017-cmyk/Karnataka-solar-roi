import type { Metadata } from "next";
import { ImpactDashboard } from "@/components/home/ImpactDashboard";

export const metadata: Metadata = {
  title: "Environmental impact",
  description: "Live totals of modelled rooftop solar capacity, annual clean electricity and CO₂ avoided from Karnataka solar ROI estimates. Supports UN SDG 7 and SDG 13.",
};

export default function ImpactPage() {
  return (
    <div className="gd-section" style={{ gap: 22 }}>
      <header className="gd-view-head" style={{ display: "block" }}>
        <h1 className="gd-h1">Environmental impact</h1>
        <p className="gd-lead">Cumulative modelled capacity, clean electricity and avoided emissions across all estimates — live from the calculation service.</p>
      </header>
      <ImpactDashboard />
    </div>
  );
}
