import type { Metadata } from "next";
import { MethodologyDashboard } from "@/components/methodology/MethodologyDashboard";

export const metadata: Metadata = {
  title: "Methodology, tariffs & assumptions",
  description: "Every tariff, export rate, subsidy slab, cost tier and generation assumption behind the Karnataka rooftop solar calculator, with verification status and sources.",
};

export default function MethodologyPage() {
  return (
    <div className="gd-section" style={{ gap: 22 }}>
      <header className="gd-view-head" style={{ display: "block" }}>
        <h1 className="gd-h1">Methodology &amp; assumptions</h1>
        <p className="gd-lead">Full transparency on the numbers behind your estimate — tariffs, subsidy rules, costs, generation data and how well each is verified.</p>
      </header>
      <MethodologyDashboard />
    </div>
  );
}
