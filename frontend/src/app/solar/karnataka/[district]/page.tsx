import { CloudRain, Compass, Gauge, Sun } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalculatorForm } from "@/components/calculator/CalculatorForm";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Notice } from "@/components/ui/notice";
import { StatusBadge } from "@/components/ui/status-badge";
import { api, tryServer, type District } from "@/lib/api";
import { formatDate, formatInt } from "@/lib/format";
import { sortDistricts } from "@/lib/districts";

export const dynamic = "force-dynamic";
export const dynamicParams = true;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateStaticParams() {
  const list = await tryServer(() => api.districts());
  return (list ?? []).map((d) => ({ district: d.district_id }));
}

async function load(slug: string): Promise<{ list: District[] | null; district: District | undefined }> {
  const list = await tryServer(() => api.districts());
  return { list, district: list?.find((d) => d.district_id === slug) };
}

export async function generateMetadata({ params }: { params: Promise<{ district: string }> }): Promise<Metadata> {
  const { district: slug } = await params;
  const { district } = await load(slug);
  if (!district) return { title: "Rooftop solar in Karnataka" };
  const title = `Rooftop solar in ${district.district_name}: yield, ${district.discom} & subsidy`;
  const description = `${district.district_name} (${district.discom}, ${district.climate_zone}) averages ${district.annual_yield_kwh_kwp} kWh per kWp per year (PVGIS-ERA5). Estimate your rooftop solar ROI. Estimates only, not financial advice.`;
  return { title, description, alternates: { canonical: `/solar/karnataka/${district.district_id}` }, openGraph: { title, description, type: "website" } };
}

function monsoonText(zone: string): string {
  const z = zone.toLowerCase();
  if (z.includes("coastal") || z.includes("malnad"))
    return "This is a Coastal/Malnad zone: June–September generation is significantly lower than the rest of the year. Reference data puts each of those months at roughly 4.9%–6.1% of annual output, so expect the monsoon bills to be less offset by solar.";
  return "Generation is not uniform through the year — the monsoon months (June–September) typically produce less than the dry season. Your annual yield is an average across all months.";
}

export default async function DistrictPage({ params }: { params: Promise<{ district: string }> }) {
  const { district: slug } = await params;
  const { list, district } = await load(slug);
  if (list && !district) notFound();

  if (!district) {
    return (
      <div className="gd-section">
        <header className="gd-view-head" style={{ display: "block" }}><h1 className="gd-h1">Rooftop solar in Karnataka</h1></header>
        <Notice tone="warn" role="status">District details are unavailable while the calculation service is offline. You can still try the calculator once it’s back — please refresh shortly.</Notice>
        <CalculatorForm initialDistrictId={slug} />
      </div>
    );
  }

  const sample = 3 * district.annual_yield_kwh_kwp;
  const faq = [
    { q: `How much sunlight does ${district.district_name} get for solar?`, a: `${district.district_name} has a modelled yield of ${district.annual_yield_kwh_kwp} kWh per kWp per year (PVGIS-ERA5, ${district.pvgis_tilt_deg}° tilt, 14% system losses).` },
    { q: `Which electricity company serves ${district.district_name}?`, a: `${district.district_name} is served by ${district.discom}.` },
    { q: "Is this a financial estimate?", a: "No. Estimates only, not financial advice. Use the calculator for a full estimate." },
  ];
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    { "@context": "https://schema.org", "@type": "WebApplication", name: `Rooftop solar ROI calculator — ${district.district_name}`, applicationCategory: "FinanceApplication", operatingSystem: "Web", url: `${SITE_URL}/solar/karnataka/${district.district_id}`, areaServed: `${district.district_name}, Karnataka, India` },
  ];

  return (
    <div className="gd-section" style={{ gap: 22 }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="gd-view-head" style={{ display: "block" }}>
        <h1 className="gd-h1">Rooftop solar in {district.district_name}</h1>
        <p className="gd-lead">{district.discom} · {district.climate_zone} · {district.annual_yield_kwh_kwp} kWh/kWp/year</p>
      </header>

      <dl className="gd-facts">
        <div><dt>ESCOM</dt><dd>{district.discom}</dd></div>
        <div><dt>Climate zone</dt><dd>{district.climate_zone}</dd></div>
        <div><dt>Annual PVGIS yield</dt><dd className="gd-num">{district.annual_yield_kwh_kwp} kWh/kWp</dd></div>
        <div><dt>Panel tilt modelled</dt><dd className="gd-num">{district.pvgis_tilt_deg}°</dd></div>
        <div><dt>Data source</dt><dd>{district.pvgis_database}</dd></div>
        <div><dt>Verification</dt><dd><StatusBadge status={district.pvgis_status} /></dd></div>
        <div><dt>Last verified</dt><dd>{formatDate(district.last_verified)}</dd></div>
      </dl>

      <div className="gd-grid-2">
        <GlassPanel solid headingLevel={3} title="Illustration: a 3 kWp system">
          <p className="gd-prose" style={{ fontSize: 14.5, lineHeight: 1.6 }}>
            <Gauge aria-hidden="true" className="gd-inline-icon" />At {district.annual_yield_kwh_kwp} kWh/kWp/year, a 3 kWp system would generate roughly <strong className="gd-num">{formatInt(sample)} kWh</strong> a year in {district.district_name}. This is a generation figure only — not a savings or financial estimate. Run the calculator for one.
          </p>
        </GlassPanel>
        <GlassPanel solid headingLevel={3} title="Monsoon &amp; seasonality">
          <p className="gd-prose" style={{ fontSize: 14.5, lineHeight: 1.6 }}><CloudRain aria-hidden="true" className="gd-inline-icon" />{monsoonText(district.climate_zone)}</p>
        </GlassPanel>
        <GlassPanel solid headingLevel={3} title="Guidance for this district">
          <p className="gd-prose" style={{ fontSize: 14.5, lineHeight: 1.6 }}><Compass aria-hidden="true" className="gd-inline-icon" />Use a shadow-free, south-facing roof where possible, and confirm the connection process with {district.discom}. {district.district_id === "vijayanagara" ? "Pincode records for Vijayanagara may map to Ballari because the India Post directory predates the district split. " : ""}PM Surya Ghar assistance of up to ₹78,000 needs DCR modules and approval.</p>
        </GlassPanel>
        <GlassPanel solid headingLevel={3} title="FAQ">
          <div className="gd-faq">{faq.map((f) => <details key={f.q}><summary>{f.q}</summary><div>{f.a}</div></details>)}</div>
        </GlassPanel>
      </div>

      <section id="calculator" aria-labelledby="dc-h">
        <GlassPanel solid title={<span id="dc-h">Calculate for {district.district_name}</span>} subtitle="Estimates only, not financial advice.">
          <CalculatorForm initialDistrictId={district.district_id} initialDistricts={sortDistricts(list ?? [])} />
        </GlassPanel>
      </section>
      <p className="gd-hint"><Sun aria-hidden="true" className="gd-inline-icon" />Yield data: PVGIS-ERA5.</p>
    </div>
  );
}
