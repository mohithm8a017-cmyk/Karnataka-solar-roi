import { ArrowDown, CircleCheck, SunMedium } from "lucide-react";
import Link from "next/link";
import { CalculatorForm } from "@/components/calculator/CalculatorForm";
import { Faq, FinalCta, HowItWorks, KnowledgeGrid, TransparencySection } from "@/components/home/HomeSections";
import { ImpactStrip } from "@/components/home/ImpactStrip";
import { GlassPanel } from "@/components/ui/glass-panel";

export default function HomePage() {
  return (
    <div className="gd-section" style={{ gap: 36 }}>
      <section className="gd-hero" aria-labelledby="hero-h">
        <div className="gd-hero-copy">
          <span className="gd-eyebrow"><SunMedium aria-hidden="true" />Karnataka rooftop solar · 5 ESCOMs · 31 districts</span>
          <h1 className="gd-h1" id="hero-h">Your Rooftop. Your Energy. Your Returns.</h1>
          <p className="gd-lead">Understand your rooftop solar investment with Karnataka-specific solar generation data, electricity tariffs and government subsidy rules.</p>
          <ul className="gd-hero-points">
            {["BESCOM · MESCOM · HESCOM · GESCOM · CESC", "PM Surya Ghar subsidy up to ₹78,000", "KERC FY2026-27 tariff backing", "PVGIS-ERA5 generation data"].map((t) => (
              <li key={t}><CircleCheck aria-hidden="true" />{t}</li>
            ))}
          </ul>
          <div className="gd-hero-cta">
            <Link href="#calculator" className="gd-primary gd-primary-lg">Calculate My Solar ROI<ArrowDown aria-hidden="true" /></Link>
            <Link href="/methodology" className="gd-ghost">How we calculate</Link>
          </div>
        </div>
        <div className="gd-hero-visual">
          <div className="gd-hero-card" role="img" aria-label="Abstract rooftop solar panel illustration">
            <em>Up to</em>
            <strong>₹78,000</strong>
            <span>PM Surya Ghar central subsidy for eligible residential systems (DCR modules required; approval not guaranteed).</span>
          </div>
          <div className="gd-hero-chips">
            <div className="gd-hero-chip"><strong>5</strong><span>Karnataka ESCOMs</span></div>
            <div className="gd-hero-chip"><strong>31</strong><span>Districts covered</span></div>
            <div className="gd-hero-chip"><strong>25 yrs</strong><span>Cash-flow projection</span></div>
          </div>
        </div>
      </section>

      <section id="calculator" className="gd-section" aria-labelledby="calc-h">
        <GlassPanel solid title={<span id="calc-h">Solar ROI calculator</span>} subtitle="Estimates only, not financial advice.">
          <CalculatorForm />
        </GlassPanel>
      </section>

      <ImpactStrip />
      <HowItWorks />
      <KnowledgeGrid />
      <TransparencySection />
      <Faq />
      <FinalCta />
    </div>
  );
}
