import { Briefcase, Code2, Mail, MapPin, ScrollText, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Notice } from "@/components/ui/notice";
import { api, tryServer } from "@/lib/api";
import { sortDistricts } from "@/lib/districts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Information: builder, district guides, privacy & disclaimer",
  description: "About the creator Mohith M, Karnataka district rooftop solar guides by ESCOM, privacy notice, and disclaimer.",
};

export default async function InformationPage() {
  const list = await tryServer(() => api.districts());
  const districts = list ? sortDistricts(list) : null;
  const byEscom = new Map<string, typeof districts>();
  districts?.forEach((d) => byEscom.set(d.discom, [...(byEscom.get(d.discom) ?? []), d]));

  return (
    <div className="gd-section" style={{ gap: 22 }}>
      <header className="gd-view-head" style={{ display: "block" }}>
        <h1 className="gd-h1">Information</h1>
        <p className="gd-lead">About the builder, district solar guides, how your data is handled, and the limits of the estimates.</p>
      </header>

      <GlassPanel
        solid
        headingLevel={2}
        title="Built by Mohith M"
        subtitle="Independent developer · Karnataka Rooftop Solar ROI Calculator (Idea B5)"
      >
        <div className="gd-prose">
          <p>
            This calculator was designed and engineered by <strong>Mohith M</strong> to give Karnataka households transparent, source-backed rooftop solar sizing and 25-year financial projections across all five ESCOMs (BESCOM, MESCOM, HESCOM, GESCOM, and CESC).
          </p>
          <p>
            <strong>Independence policy:</strong> This is an independent project and is not affiliated with BESCOM, KERC, or MNRE. Installers cannot pay to alter ROI calculations, payback periods, or subsidy numbers.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "12px" }}>
            <a
              href="https://github.com/mohithm8a017-cmyk"
              target="_blank"
              rel="noopener noreferrer"
              className="gd-chip-btn"
            >
              <Code2 size={15} aria-hidden="true" /> GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/mohith-m-51a01b384"
              target="_blank"
              rel="noopener noreferrer"
              className="gd-chip-btn"
            >
              <Briefcase size={15} aria-hidden="true" /> LinkedIn
            </a>
            <a href="mailto:mohith.m8a017@gmail.com" className="gd-chip-btn">
              <Mail size={15} aria-hidden="true" /> mohith.m8a017@gmail.com
            </a>
          </div>
        </div>
      </GlassPanel>

      <div className="gd-grid-2">
        <Link href="/privacy" className="gd-panel gd-info-card">
          <span className="gd-list-icon" aria-hidden="true"><ShieldCheck /></span>
          <h2 className="gd-h2" style={{ fontSize: 18 }}>Privacy &amp; consent (DPDP)</h2>
          <p>What is collected, how consent is recorded, and how to request deletion.</p>
        </Link>
        <Link href="/disclaimer" className="gd-panel gd-info-card">
          <span className="gd-list-icon" aria-hidden="true"><ScrollText /></span>
          <h2 className="gd-h2" style={{ fontSize: 18 }}>Disclaimer</h2>
          <p>Estimates only, not financial advice — and why.</p>
        </Link>
      </div>

      <section className="gd-section" aria-labelledby="dist-h">
        <h2 className="gd-h2" id="dist-h">Karnataka district guides</h2>
        {!districts ? (
          <Notice tone="warn" role="status">District list is unavailable while the calculation service is offline. Please refresh in a moment.</Notice>
        ) : (
          Array.from(byEscom.entries()).map(([escom, ds]) => (
            <GlassPanel key={escom} headingLevel={3} title={escom} subtitle={`${ds?.length ?? 0} districts`}>
              <ul className="gd-chips" style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {ds?.map((d) => (
                  <li key={d.district_id}>
                    <Link className="gd-chip-btn" href={`/solar/karnataka/${d.district_id}`}>
                      <MapPin aria-hidden="true" />{d.district_name}
                    </Link>
                  </li>
                ))}
              </ul>
            </GlassPanel>
          ))
        )}
      </section>
    </div>
  );
}