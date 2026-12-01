"use client";

import {
  BadgeIndianRupee, CalendarClock, ChevronDown, ClipboardCheck, Copy, FileSearch, Gauge, MapPin, PencilLine, PiggyBank, Plug, Sun, TrendingUp, Zap,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { InstallerLeadModal } from "@/components/leads/InstallerLeadModal";
import { GlassPanel } from "@/components/ui/glass-panel";
import { MetricCard } from "@/components/ui/metric-card";
import { Counter } from "@/components/ui/counter";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { useEntrance } from "@/hooks/use-entrance";
import { api, ApiError, describeError, isAbortError, type CalculationResult, type ScenarioKey } from "@/lib/api";
import { formatDate, formatINR, formatKwp, formatNumber1, formatNumber2, formatPercent1 } from "@/lib/format";
import { AssumptionsDrawer } from "./AssumptionsDrawer";
import { CashFlowTable } from "./CashFlowTable";
import { EnvironmentalImpact } from "./EnvironmentalImpact";

const CashFlowChart = dynamic(() => import("./CashFlowChart").then((m) => m.CashFlowChart), {
  ssr: false,
  loading: () => <Skeleton h={300} />,
});

const SCENARIOS: { key: ScenarioKey; label: string }[] = [
  { key: "conservative", label: "Conservative" },
  { key: "expected", label: "Expected" },
  { key: "optimistic", label: "Optimistic" },
];

const LIMITING: Record<string, string> = {
  CONSUMPTION: "Sized to your electricity consumption",
  ROOF_AREA: "Limited by your shadow-free roof area",
  SANCTIONED_LOAD: "Limited by your sanctioned load",
  RESIDENTIAL_CAP_10KWP: "Limited by the 10 kWp residential cap",
  ROOF_TOO_SMALL: "Roof is too small for the minimum system",
};

export function ResultDashboard({ id }: { id: string }) {
  const [data, setData] = useState<CalculationResult | null>(null);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setError(null);
    setData(null);
    api
      .result(id, ctrl.signal)
      .then(setData)
      .catch((e) => {
        if (isAbortError(e)) return;
        const status = e instanceof ApiError ? e.status : 0;
        setError({
          status,
          message: status === 404 ? "We couldn’t find a saved estimate with this link." : describeError(e, "This estimate could not be loaded."),
        });
      });
    return () => ctrl.abort();
  }, [id, attempt]);

  if (error) {
    return (
      <div className="gd-section">
        <header className="gd-view-head"><h1>{error.status === 404 ? "Estimate not found" : "Couldn’t load your estimate"}</h1></header>
        <Notice tone={error.status === 404 ? "warn" : "danger"} role="alert">{error.message}</Notice>
        <div className="gd-hero-cta">
          {error.status !== 404 && <button type="button" className="gd-secondary" onClick={() => setAttempt((n) => n + 1)}>Try again</button>}
          <Link href="/#calculator" className="gd-primary">Start a new estimate</Link>
        </div>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="gd-section" aria-busy="true" aria-live="polite">
        <span className="gd-sr" role="status">Loading your solar estimate…</span>
        <Skeleton h={48} w="55%" /><Skeleton h={90} />
        <div className="gd-kpis">{[0, 1, 2, 3].map((i) => <Skeleton key={i} h={150} />)}</div>
        <Skeleton h={320} />
      </div>
    );
  }
  return <Loaded data={data} />;
}

function Loaded({ data }: { data: CalculationResult }) {
  const root = useRef<HTMLDivElement>(null);
  useEntrance(root);
  const [scenarioKey, setScenarioKey] = useState<ScenarioKey>("expected");
  const [tableOpen, setTableOpen] = useState(false);
  const [leadOpen, setLeadOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");

  const scenario = data.scenarios[scenarioKey];
  const inverterYears = useMemo(() => {
    const costs = scenario.yearly_cash_flows.map((r) => r.om_and_inverter_inr).sort((a, b) => a - b);
    const med = costs[Math.floor(costs.length / 2)] ?? 0;
    return scenario.yearly_cash_flows.filter((r) => med > 0 && r.om_and_inverter_inr > med * 2).map((r) => r.year);
  }, [scenario]);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
    setTimeout(() => setCopied("idle"), 2600);
  }, []);

  const pct = (r: number) => `${formatNumber1(r * 100)}%`;
  const limitingText = LIMITING[data.limiting_factor];

  return (
    <div className="gd-section" ref={root}>
      <header className="gd-results-head">
        <div>
          <h1 className="gd-h1">Your rooftop solar estimate</h1>
          <p className="gd-lead">{data.district_name} · {data.discom} · calculated {formatDate(data.created_at, true)}</p>
        </div>
        <div className="gd-hero-cta">
          <Link className="gd-secondary" href={`/?edit=${encodeURIComponent(data.calculation_id)}&district=${encodeURIComponent(data.district_id)}#calculator`}>
            <PencilLine aria-hidden="true" />Edit inputs
          </Link>
          <button type="button" className="gd-secondary" onClick={copy}>
            <Copy aria-hidden="true" />{copied === "ok" ? "Link copied" : copied === "fail" ? "Copy failed — copy from the address bar" : "Copy share link"}
          </button>
          <span className="gd-sr" role="status">{copied === "ok" ? "Share link copied to clipboard" : ""}</span>
        </div>
      </header>

      <Notice tone="warn">
        <p className="gd-notice-strong">Estimates only, not financial advice.</p>
        <p>{data.disclaimer}</p>
      </Notice>

      <div className="gd-chips-row" aria-label="Calculation inputs and location">
        <span className="gd-info-chip"><MapPin aria-hidden="true" />{data.district_name}</span>
        <span className="gd-info-chip"><Plug aria-hidden="true" /><span>ESCOM: <b>{data.discom}</b></span></span>
        <span className="gd-info-chip"><Sun aria-hidden="true" />{data.climate_zone}</span>
        <span className="gd-info-chip"><Zap aria-hidden="true" /><span><b className="gd-num">{formatNumber1(data.estimated_monthly_units_kwh)}</b> units/month</span></span>
        <span className="gd-info-chip"><BadgeIndianRupee aria-hidden="true" /><span><b className="gd-num">{formatINR(data.estimated_monthly_bill_inr)}</b>/month bill</span></span>
        <span className="gd-info-chip"><Gauge aria-hidden="true" /><span><b className="gd-num">{formatNumber1(data.annual_yield_kwh_kwp)}</b> kWh/kWp/yr</span></span>
        <span className="gd-info-chip"><CalendarClock aria-hidden="true" />{formatDate(data.created_at)}</span>
      </div>

      {data.warnings.length > 0 && (
        <Notice tone="warn" role="status">
          <strong>{data.warnings.length === 1 ? "Important note from the calculation" : "Important notes from the calculation"}</strong>
          <ul>{data.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
        </Notice>
      )}

      <div>
        <p className="gd-label" id="scn">Tariff-escalation scenario</p>
        <div className="gd-seg gd-seg-full gd-seg-scroll" role="radiogroup" aria-labelledby="scn">
          {SCENARIOS.map(({ key, label }) => (
            <button type="button" role="radio" key={key} aria-checked={scenarioKey === key} onClick={() => setScenarioKey(key)}>
              {label} · {pct(data.scenarios[key].escalation_rate)}/yr
            </button>
          ))}
        </div>
        <p className="gd-hint" style={{ marginBlockStart: 6 }}>How fast grid electricity prices are assumed to rise each year. Changes savings, payback, NPV, IRR, the chart and the table.</p>
      </div>

      <div className="gd-kpis">
        <MetricCard label="Recommended capacity" icon={<Sun />} tone="teal" solid
          value={<Counter value={data.recommended_kwp} format="decimal2" suffix=" kWp" />}
          caption={<>{limitingText ? `${limitingText}. ` : ""}Limiting factor: <b>{data.limiting_factor}</b></>}>
          <p className="gd-metric-sub"><span>Uncapped: <b>{formatKwp(data.uncapped_kwp)}</b></span><span>Roof cap: <b>{formatKwp(data.roof_cap_kwp)}</b></span></p>
        </MetricCard>
        <MetricCard label="Installation investment" icon={<PiggyBank />} solid
          value={<Counter value={data.net_cost_inr} format="inr" />}
          caption="Net cost after subsidy">
          <p className="gd-metric-sub"><span>Gross: <b>{formatINR(data.gross_cost_inr)}</b></span><span>Subsidy: <b>{formatINR(data.subsidy_inr)}</b></span></p>
          <p className="gd-metric-sub"><span>Quote range: <b>{formatINR(data.cost_range_low_inr)}–{formatINR(data.cost_range_high_inr)}</b></span></p>
        </MetricCard>
        <MetricCard label="Payback" icon={<CalendarClock />} solid tone={scenario.payback_years === null ? "attention" : undefined}
          value={scenario.payback_years === null ? "Beyond 25 yrs" : <Counter value={scenario.payback_years} format="decimal1" suffix=" yrs" />}
          caption={scenario.payback_years === null ? "Not recovered within the 25-year model horizon" : "Interpolated from yearly cash flow"}>
          <p className="gd-metric-sub"><span>Year-1 savings: <b>{formatINR(scenario.first_year_savings_inr)}</b></span></p>
        </MetricCard>
        <MetricCard label="Long-term returns" icon={<TrendingUp />} solid
          value={<Counter value={scenario.twenty_five_year_net_savings_inr} format="inr" />}
          caption="25-year net savings">
          <p className="gd-metric-sub"><span>NPV (8%): <b>{formatINR(scenario.npv_inr)}</b></span><span>IRR: <b>{scenario.irr_fraction === null ? "Unavailable" : formatPercent1(scenario.irr_fraction)}</b></span></p>
        </MetricCard>
      </div>

      <GlassPanel solid title="25-year cumulative cash flow" subtitle={`${SCENARIOS.find((s) => s.key === scenarioKey)?.label} scenario · ${pct(scenario.escalation_rate)} yearly tariff escalation · net of O&M and inverter replacement`}>
        <CashFlowChart rows={scenario.yearly_cash_flows} paybackYears={scenario.payback_years} />
        <p className="gd-hint" style={{ marginBlockStart: 8 }}>
          Exports are credited at ₹{formatNumber2(data.export_rate_per_kwh)}/kWh for this system size. Because exports earn less than imported power costs, oversizing beyond your consumption can reduce returns.
        </p>
      </GlassPanel>

      <GlassPanel title="Cash-flow breakdown" subtitle="All 25 yearly records for the selected scenario"
        action={
          <button type="button" className="gd-ghost" aria-expanded={tableOpen} aria-controls="cf-table" onClick={() => setTableOpen((o) => !o)}>
            {tableOpen ? "Hide table" : "Show table"}<ChevronDown aria-hidden="true" style={{ transform: tableOpen ? "rotate(180deg)" : undefined }} />
          </button>
        }>
        <div id="cf-table" hidden={!tableOpen}>
          {tableOpen && <CashFlowTable rows={scenario.yearly_cash_flows} paybackYears={scenario.payback_years} inverterYears={inverterYears} />}
        </div>
      </GlassPanel>

      <EnvironmentalImpact result={data} scenario={scenario} />

      <section className="gd-panel gd-quote-card" data-gd-enter>
        <div>
          <h2>Get installer quotes</h2>
          <p>Optional. Share contact details with explicit consent to request quotations for {formatKwp(data.recommended_kwp)} in {data.district_name}. Actual quotes will differ from this estimate.</p>
        </div>
        <div className="gd-hero-cta">
          <button type="button" className="gd-primary" onClick={() => setLeadOpen(true)}><ClipboardCheck aria-hidden="true" />Get Installer Quotes</button>
          <button type="button" className="gd-secondary" onClick={() => setSourcesOpen(true)}><FileSearch aria-hidden="true" />Assumptions &amp; sources</button>
        </div>
      </section>

      {leadOpen && (
        <InstallerLeadModal calculationId={data.calculation_id} districtId={data.district_id} districtName={data.district_name} recommendedKwp={data.recommended_kwp} close={() => setLeadOpen(false)} />
      )}
      {sourcesOpen && <AssumptionsDrawer sources={data.sources_snapshot} close={() => setSourcesOpen(false)} />}
    </div>
  );
}
