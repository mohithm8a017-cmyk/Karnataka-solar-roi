"use client";

import { Activity, Leaf, Sun, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Counter } from "@/components/ui/counter";
import { MetricCard } from "@/components/ui/metric-card";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { useEntrance } from "@/hooks/use-entrance";
import { api, describeError, isAbortError, type ImpactResponse } from "@/lib/api";
import { formatDate, formatKg, formatTonnes } from "@/lib/format";

export function useImpact() {
  const [data, setData] = useState<ImpactResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    setError(null);
    api.impact(ctrl.signal).then(setData).catch((e) => {
      if (!isAbortError(e)) setError(describeError(e, "Live impact figures are unavailable right now."));
    });
    return () => ctrl.abort();
  }, [attempt]);
  return { data, error, retry: () => setAttempt((n) => n + 1) };
}

export function ImpactCards({ data }: { data: ImpactResponse }) {
  const root = useRef<HTMLDivElement>(null);
  useEntrance(root);
  return (
    <div className="gd-grid-4" ref={root}>
      <MetricCard label="Calculations run" icon={<Activity />} value={<Counter value={data.total_calculations} />} caption="Estimates generated on this platform" />
      <MetricCard label="Modelled capacity" icon={<Sun />} tone="teal" value={<Counter value={data.cumulative_kwp} format="decimal1" suffix=" kWp" />} caption="Cumulative recommended systems" />
      <MetricCard label="Clean energy / year" icon={<Zap />} value={<Counter value={data.cumulative_annual_kwh} suffix=" kWh" />} caption="Annual modelled generation" />
      <MetricCard label="CO₂ avoided / year" icon={<Leaf />} value={<span title={formatKg(data.cumulative_annual_co2_kg)}>{formatTonnes(data.cumulative_annual_co2_kg)}</span>} caption={`${formatKg(data.cumulative_annual_co2_kg)} per year`} />
    </div>
  );
}

/** Live /impact strip. Shows nothing invented: skeleton while loading, a clear message if the API is down. */
export function ImpactStrip() {
  const { data, error, retry } = useImpact();
  return (
    <section className="gd-section" aria-labelledby="impact-strip-h">
      <div className="gd-section-head">
        <h2 className="gd-h2" id="impact-strip-h">Live platform impact</h2>
        <p className="gd-lead">Totals across every estimate run here — modelled, not installed capacity.</p>
      </div>
      {error ? (
        <Notice tone="warn" role="status">{error} <button type="button" className="gd-row-btn" onClick={retry}>Retry</button></Notice>
      ) : data ? (
        <>
          <ImpactCards data={data} />
          <p className="gd-hint">Updated {formatDate(data.updated_at, true)} · Supports UN SDG 7 and SDG 13.</p>
        </>
      ) : (
        <div className="gd-grid-4" aria-busy="true">{[0, 1, 2, 3].map((i) => <Skeleton key={i} h={130} />)}</div>
      )}
    </section>
  );
}
