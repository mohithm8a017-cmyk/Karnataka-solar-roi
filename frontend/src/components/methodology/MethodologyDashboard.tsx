"use client";

import { ExternalLink } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { useEntrance } from "@/hooks/use-entrance";
import { api, describeError, isAbortError, type Assumptions } from "@/lib/api";
import { formatDate, formatINR, formatNumber2, formatPercent1 } from "@/lib/format";
import { safeHttpUrl } from "@/lib/status";

function Table({ caption, head, children }: { caption: string; head: string[]; children: ReactNode }) {
  return (
    <div className="gd-table-wrap" tabIndex={0} role="region" aria-label={`${caption} (scrollable)`}>
      <table style={{ minInlineSize: 560 }}>
        <caption className="gd-sr">{caption}</caption>
        <thead><tr>{head.map((h, i) => <th key={h} scope="col" style={i === 0 ? undefined : { textAlign: "start" }}>{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
const L = { textAlign: "start" as const, whiteSpace: "normal" as const };

function Link_({ url }: { url: string | null }) {
  const u = safeHttpUrl(url);
  return u ? <a className="gd-link" href={u} target="_blank" rel="noopener noreferrer">Source<ExternalLink aria-hidden="true" /><span className="gd-sr"> (opens in a new tab)</span></a> : <span className="gd-hint">—</span>;
}

export function MethodologyDashboard() {
  const [data, setData] = useState<Assumptions | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  useEntrance(root);

  useEffect(() => {
    const ctrl = new AbortController();
    setError(null);
    api.assumptions(ctrl.signal).then(setData).catch((e) => {
      if (!isAbortError(e)) setError(describeError(e, "Assumptions could not be loaded."));
    });
    return () => ctrl.abort();
  }, [attempt]);

  if (error) return <Notice tone="danger" role="alert">{error} <button type="button" className="gd-row-btn" onClick={() => setAttempt((n) => n + 1)}>Retry</button></Notice>;
  if (!data) return <div className="gd-section" aria-busy="true">{[0, 1, 2].map((i) => <Skeleton key={i} h={180} />)}</div>;

  const groups = Array.from(new Set(data.defaults.map((d) => d.category)));
  return (
    <div className="gd-section" ref={root}>
      <Notice tone="info"><p>Every value below is read live from the calculation service. Statuses show how well each item has been verified — pending or unverified items are not officially confirmed.</p></Notice>

      <GlassPanel solid title="Engine defaults &amp; generation assumptions" subtitle="Parameters the engine uses, grouped by category">
        <div style={{ display: "grid", gap: 18 }}>
          {groups.map((g) => (
            <div key={g}>
              <h3 className="gd-label" style={{ marginBlockEnd: 8 }}>{g}</h3>
              <Table caption={`${g} parameters`} head={["Parameter", "Value", "Scenario", "Status", "Notes"]}>
                {data.defaults.filter((d) => d.category === g).map((d, i) => (
                  <tr key={`${d.name}-${i}`}>
                    <th scope="row" style={L}>{d.name.replace(/_/g, " ")}</th>
                    <td style={L}>{d.value}{d.unit ? ` ${d.unit}` : ""}</td>
                    <td style={L}>{d.scenario ?? "—"}</td>
                    <td style={L}><StatusBadge status={d.status} /></td>
                    <td style={L}>{d.notes ?? "—"}</td>
                  </tr>
                ))}
              </Table>
            </div>
          ))}
        </div>
      </GlassPanel>

      <GlassPanel solid title="Retail energy tariffs" subtitle="Energy charge per unit by ESCOM and category">
        <Table caption="Retail energy tariffs" head={["ESCOM", "Category", "Rate (₹/kWh)", "Valid from", "Valid to", "Status", "Last verified", "Source"]}>
          {data.tariffs.map((t, i) => (
            <tr key={i}>
              <th scope="row" style={L}>{t.utility}</th><td style={L}>{t.category}</td><td style={L}>{formatNumber2(t.rate_inr_kwh)}</td>
              <td style={L}>{formatDate(t.valid_from)}</td><td style={L}>{formatDate(t.valid_to)}</td>
              <td style={L}><StatusBadge status={t.status} /></td><td style={L}>{formatDate(t.last_verified)}</td><td style={L}><Link_ url={t.source_url} /></td>
            </tr>
          ))}
        </Table>
      </GlassPanel>

      <div className="gd-grid-2">
        <GlassPanel solid title="Fixed charges" subtitle="Per kW of sanctioned load, per month">
          <Table caption="Fixed charges" head={["ESCOM", "₹/kW/month", "Status", "Last verified"]}>
            {data.fixed_charges.map((f, i) => (
              <tr key={i}><th scope="row" style={L}>{f.utility}</th><td style={L}>{formatINR(f.rate_inr_kw)}</td><td style={L}><StatusBadge status={f.status} /></td><td style={L}>{formatDate(f.last_verified)}</td></tr>
            ))}
          </Table>
        </GlassPanel>
        <GlassPanel solid title="FPPCA, P&amp;G surcharge &amp; electricity duty" subtitle="Per unit surcharges and duty share">
          <Table caption="Surcharges" head={["ESCOM", "FPPCA ₹/kWh", "P&G ₹/kWh", "Duty", "Status", "Last verified"]}>
            {data.surcharges.map((s, i) => (
              <tr key={i}><th scope="row" style={L}>{s.utility}</th><td style={L}>{formatNumber2(s.fppca)}</td><td style={L}>{formatNumber2(s.pg_surcharge)}</td><td style={L}>{formatPercent1(s.duty_fraction)}</td><td style={L}><StatusBadge status={s.status} /></td><td style={L}>{formatDate(s.last_verified)}</td></tr>
            ))}
          </Table>
        </GlassPanel>
      </div>

      <GlassPanel solid title="Net-metering export rates" subtitle="What exported solar units are credited at, with the settlement rule">
        <Table caption="Export rates" head={["Category", "Capacity band / scheme", "₹/kWh", "Settlement", "Status", "Checked on"]}>
          {data.export_rates.map((e, i) => (
            <tr key={i}><th scope="row" style={L}>{e.category}</th><td style={L}>{e.band}</td><td style={L}>{formatNumber2(e.rate_inr_kwh)}</td><td style={L}>{e.settlement ?? "—"}</td><td style={L}><StatusBadge status={e.status} /></td><td style={L}>{formatDate(e.checked_on)}</td></tr>
          ))}
        </Table>
      </GlassPanel>

      <div className="gd-grid-2">
        <GlassPanel solid title="PM Surya Ghar subsidy slabs">
          <Table caption="Subsidy slabs" head={["Slab", "₹/kW", "Slab cap", "Status"]}>
            {data.subsidies.map((s, i) => (
              <tr key={i}><th scope="row" style={L}>{s.slab}</th><td style={L}>{formatINR(s.rate_inr_kw)}</td><td style={L}>{formatINR(s.max_cap)}</td><td style={L}><StatusBadge status={s.status} /></td></tr>
            ))}
          </Table>
          <p className="gd-hint" style={{ marginBlockStart: 8 }}>Subsidy requires DCR modules and approval; Karnataka adds no state top-up. Eligibility is not guaranteed.</p>
        </GlassPanel>
        <GlassPanel solid title="Installation cost (CAPEX) tiers">
          <Table caption="Cost tiers" head={["Tier", "From kWp", "Below kWp", "Base ₹", "₹ per kWp", "Status"]}>
            {data.cost_tiers.map((c, i) => (
              <tr key={i}><th scope="row" style={L}>{c.tier}</th><td style={L}>{c.min_kwp}</td><td style={L}>{c.max_kwp}</td><td style={L}>{formatINR(c.base_inr)}</td><td style={L}>{formatINR(c.per_kwp_inr)}</td><td style={L}><StatusBadge status={c.status} /></td></tr>
            ))}
          </Table>
        </GlassPanel>
      </div>
    </div>
  );
}
