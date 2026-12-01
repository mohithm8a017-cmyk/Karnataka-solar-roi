import { BadgeIndianRupee, CloudRain, Database, FileCheck2, Gauge, Home, Receipt, ShieldCheck, Sun, Waypoints, ChevronDown, Zap } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

function Card({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <article className="gd-panel gd-info-card">
      <span className="gd-list-icon" aria-hidden="true">{icon}</span>
      <h3>{title}</h3>
      <p>{children}</p>
    </article>
  );
}

export function HowItWorks() {
  const steps = [
    ["Tell us about your home", "Pick your district or pincode, then enter your monthly bill (or units, with Gruha Jyothi) and your shadow-free roof area."],
    ["The engine sizes and prices it", "A single server-side engine sizes the system, applies your ESCOM tariff, export rules and subsidy, then projects 25 years of cash flow."],
    ["Compare three scenarios", "See conservative, expected and optimistic tariff-escalation outcomes, every assumption, and its verification status."],
  ];
  return (
    <section className="gd-section" aria-labelledby="how-h">
      <div className="gd-section-head"><h2 className="gd-h2" id="how-h">How the calculator works</h2>
        <p className="gd-lead">One source of truth: every figure on your results page comes from the calculation service, never from guesses in your browser.</p></div>
      <ol className="gd-grid-3" style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {steps.map(([t, d], i) => (
          <li key={t} className="gd-panel gd-info-card"><span className="gd-step-n" aria-hidden="true">{i + 1}</span><h3>{t}</h3><p>{d}</p></li>
        ))}
      </ol>
    </section>
  );
}

export function KnowledgeGrid() {
  return (
    <section className="gd-section" aria-labelledby="know-h">
      <div className="gd-section-head"><h2 className="gd-h2" id="know-h">What shapes your returns in Karnataka</h2>
        <p className="gd-lead">Rooftop solar economics depend on sunshine, your tariff, export rules and subsidy — and Karnataka’s five ESCOMs each have their own context.</p></div>
      <div className="gd-grid-3">
        <Card icon={<Sun />} title="How rooftop solar works">Panels turn sunlight into electricity that first serves your home. With net metering, surplus power flows to the grid and is credited back, reducing what you pay for imported units.</Card>
        <Card icon={<BadgeIndianRupee />} title="PM Surya Ghar subsidy">Central assistance is up to ₹78,000 for residential rooftop systems and needs DCR (domestic-content) modules. Karnataka adds no state top-up. Eligibility and approval aren’t guaranteed — your estimate uses the subsidy the engine calculates.</Card>
        <Card icon={<Receipt />} title="Karnataka electricity billing">Domestic (LT-1) bills combine energy charges, a fixed charge based on sanctioned load, FPPCA, a pension-and-gratuity surcharge and electricity duty. The live figures and their verification status are on the <Link className="gd-link" href="/methodology">methodology page</Link>.</Card>
        <Card icon={<Waypoints />} title="Net metering (KERC DSPV Regulations 2026)">Settlement is monthly with no annual carry-forward, and export credits cannot offset fixed charges or government levies. Because export rates are lower than the price of imported power, a system much larger than your consumption can earn less per unit.</Card>
        <Card icon={<Gauge />} title="PVGIS-ERA5 generation data">District yields come from PVGIS-ERA5 satellite-based modelling at an optimal tilt with 14% system losses — from roughly 1,394 kWh/kWp/year in Dakshina Kannada to 1,540 in Vijayapura.</Card>
        <Card icon={<CloudRain />} title="Climate and monsoon effects">Generation is not uniform through the year. Coastal and Malnad districts produce noticeably less from June to September; reference data puts those months at roughly 4.9%–6.1% of annual output each.</Card>
      </div>
    </section>
  );
}

export function TransparencySection() {
  return (
    <section className="gd-section" aria-labelledby="trust-h">
      <div className="gd-section-head"><h2 className="gd-h2" id="trust-h">Data verification &amp; transparency</h2></div>
      <div className="gd-grid-3">
        <Card icon={<ShieldCheck />} title="Verified vs. pending">Every tariff, rate and subsidy carries a status. Verified and confirmed items look different from pending or unverified ones — we never dress one up as the other. Non-BESCOM tariff verification may still be pending.</Card>
        <Card icon={<FileCheck2 />} title="Sources you can open">Results include the source label, value, status, last-verified date and link for each input where available.</Card>
        <Card icon={<Database />} title="Coverage limits">The pincode list covers 1,335 pincodes across 30 districts. Vijayanagara pincodes may resolve to Ballari because the India Post directory predates the district split; Vijayanagara is still selectable by district.</Card>
      </div>
    </section>
  );
}

const FAQS: [string, string][] = [
  ["Is this financial advice?", "No. Estimates only, not financial advice. Real quotes, shading, approvals and tariff changes will move the numbers — see the disclaimer."],
  ["Why do I enter units instead of a bill with Gruha Jyothi?", "Free units can make a household’s bill ₹0 or very small even when it uses 95–190 units. Units reveal real consumption. How Gruha Jyothi interacts with rooftop net metering is an unverified working assumption, so actual savings may differ."],
  ["Why isn’t the biggest system always the best?", "Exports are credited at a rate below the cost of imported electricity, and monthly settlement means unused credits don’t carry forward. Beyond your own consumption, extra capacity earns less."],
  ["What do the three scenarios mean?", "They differ only in the assumed yearly rise in grid tariffs: conservative, expected and optimistic. They are not predictions."],
  ["Who sees my contact details?", "Only if you choose to request installer quotes, and only after you give explicit consent. Read the privacy notice for specifics."],
];

export function Faq() {
  return (
    <section className="gd-section" aria-labelledby="faq-h">
      <div className="gd-section-head"><h2 className="gd-h2" id="faq-h">Frequently asked questions</h2></div>
      <div className="gd-faq">
        {FAQS.map(([q, a]) => (
          <details key={q}><summary>{q}<ChevronDown aria-hidden="true" /></summary><div>{a}</div></details>
        ))}
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="gd-cta-band" aria-labelledby="cta-h">
      <div><h2 className="gd-h2" id="cta-h" style={{ color: "#fff" }}>See what rooftop solar could mean for your home</h2><p>Takes about a minute. No personal details needed to calculate.</p></div>
      <Link className="gd-primary gd-primary-lg" href="#calculator"><Zap aria-hidden="true" />Calculate My Solar ROI</Link>
    </section>
  );
}

export { Home as HomeIcon };
