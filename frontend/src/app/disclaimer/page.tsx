import type { Metadata } from "next";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Notice } from "@/components/ui/notice";

export const metadata: Metadata = {
  title: "Disclaimer — estimates only, not financial advice",
  description: "Limits of the Karnataka rooftop solar ROI estimates: quotes, shading, weather, approvals, subsidy, net metering, tariffs and Gruha Jyothi.",
};

const ITEMS: [string, string][] = [
  ["Not financial advice", "Estimates only, not financial advice. Outputs are modelled projections, not guarantees of savings, payback or returns."],
  ["Installer quotes will differ", "Actual installation quotes vary by installer, equipment, roof type and site. The cost range shown is an estimate."],
  ["Shading, orientation and tilt", "Generation assumes a shadow-free roof and an optimal south-facing tilt. Real roofs, shade and orientation reduce output."],
  ["Weather and monsoon seasonality", "Yield is a long-term PVGIS-ERA5 average. Actual weather varies year to year, and June–September output is markedly lower, especially in Coastal and Malnad districts."],
  ["Electrical infrastructure", "Your wiring, transformer capacity and local voltage conditions may limit or delay what can be installed or exported."],
  ["Changes in your electricity use", "Estimates assume your stated consumption stays similar. New appliances, EVs or fewer occupants change outcomes."],
  ["ESCOM approval and net metering", "Connection and net-metering need approval from your ESCOM. Terms, timelines and technical feasibility are the ESCOM’s decision."],
  ["Subsidy eligibility and DCR", "PM Surya Ghar assistance is subject to eligibility, application, approval and use of DCR (domestic-content) modules. Showing a subsidy does not mean you will receive it."],
  ["Tariff and regulatory updates", "Tariffs, export rates, net-metering rules and subsidies change. Some items are still pending verification; see the methodology page for each item’s status."],
  ["Gruha Jyothi", "Gruha Jyothi interaction with rooftop solar net metering is based on an unverified working assumption. Your actual electricity bill savings may differ."],
];

export default function DisclaimerPage() {
  return (
    <div className="gd-section" style={{ gap: 22 }}>
      <header className="gd-view-head" style={{ display: "block" }}>
        <h1 className="gd-h1">Disclaimer</h1>
        <p className="gd-lead">Please read before relying on any figure on this site.</p>
      </header>
      <Notice tone="warn"><p className="gd-notice-strong">Estimates only, not financial advice.</p></Notice>
      <div className="gd-grid-2">
        {ITEMS.map(([t, d]) => (
          <GlassPanel solid key={t} headingLevel={3} title={t}><p className="gd-prose" style={{ fontSize: 14.5, lineHeight: 1.6 }}>{d}</p></GlassPanel>
        ))}
      </div>
    </div>
  );
}
