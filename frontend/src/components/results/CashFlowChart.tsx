"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { YearlyCashFlow } from "@/lib/api";
import { formatINR, formatINRCompact } from "@/lib/format";

/** Median helper used only to *flag* unusually large cost years (e.g. inverter replacement) from backend data. */
function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
}

export function CashFlowChart({ rows, paybackYears }: { rows: YearlyCashFlow[]; paybackYears: number | null }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [active, setActive] = useState<number | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.max(280, Math.round(el.clientWidth))));
    ro.observe(el);
    setWidth(Math.max(280, Math.round(el.clientWidth)));
    return () => ro.disconnect();
  }, []);

  const model = useMemo(() => {
    const narrow = width < 520;
    const height = narrow ? 260 : 320;
    const pad = { l: narrow ? 52 : 64, r: 14, t: 18, b: 34 };
    const values = rows.map((r) => r.cumulative_cash_flow_inr);
    const lo = Math.min(0, ...values);
    const hi = Math.max(0, ...values);
    const span = hi - lo || 1;
    const yMin = lo - span * 0.06;
    const yMax = hi + span * 0.06;
    const years = rows.map((r) => r.year);
    const x0 = Math.min(...years);
    const x1 = Math.max(...years);
    const x = (yr: number) => pad.l + ((yr - x0) / Math.max(1, x1 - x0)) * (width - pad.l - pad.r);
    const y = (v: number) => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (height - pad.t - pad.b);
    const pts = rows.map((r) => [x(r.year), y(r.cumulative_cash_flow_inr)] as const);
    const line = pts.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
    const zeroY = y(0);
    const area = `${line} L${pts[pts.length - 1][0].toFixed(1)} ${zeroY.toFixed(1)} L${pts[0][0].toFixed(1)} ${zeroY.toFixed(1)} Z`;
    const ticks = Array.from({ length: 5 }, (_, i) => yMin + ((yMax - yMin) * i) / 4);
    const big = median(rows.map((r) => r.om_and_inverter_inr));
    const inverterYears = rows.filter((r) => big > 0 && r.om_and_inverter_inr > big * 2).map((r) => r.year);
    const xTicks = years.filter((yr) => yr === x0 || yr % 5 === 0);
    return { height, pad, x, y, pts, line, zeroY, area, ticks, inverterYears, xTicks, x0, x1 };
  }, [rows, width]);

  if (rows.length === 0) return <p className="gd-empty">No cash-flow records were returned for this scenario.</p>;

  const { height, pad, pts, line, zeroY, area, ticks, inverterYears, xTicks } = model;
  const act = active !== null ? rows[active] : null;
  const tipX = active !== null ? Math.min(Math.max(pts[active][0], 100), width - 100) : 0;
  const paybackX =
    paybackYears !== null && paybackYears >= model.x0 && paybackYears <= model.x1 ? model.x(paybackYears) : null;
  const first = rows[0];
  const last = rows[rows.length - 1];
  const desc = `Line chart of cumulative net cash flow over ${rows.length} years. Year ${first.year}: ${formatINR(first.cumulative_cash_flow_inr)}. Year ${last.year}: ${formatINR(last.cumulative_cash_flow_inr)}.${
    paybackYears !== null ? ` Payback at about ${paybackYears} years.` : " Cumulative cash flow does not turn positive within the period."
  }${inverterYears.length ? ` Inverter replacement cost in year ${inverterYears.join(", ")}.` : ""} The full table is available below.`;

  const move = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); setActive((a) => (a === null ? 0 : Math.min(a + 1, rows.length - 1))); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); setActive((a) => (a === null ? rows.length - 1 : Math.max(a - 1, 0))); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(rows.length - 1); }
    else if (e.key === "Escape") setActive(null);
  };

  return (
    <div className="gd-cash">
      <div
        className="gd-cash-plot"
        ref={wrap}
        tabIndex={0}
        role="group"
        aria-label="Cumulative cash flow chart. Use left and right arrow keys to read each year."
        aria-describedby={`${uid}-desc`}
        onKeyDown={move}
        onBlur={() => setActive(null)}
        onMouseLeave={() => setActive(null)}
      >
        <p className="gd-sr" id={`${uid}-desc`}>{desc}</p>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
          <defs>
            <clipPath id={`${uid}-pos`}><rect x="0" y="0" width={width} height={zeroY} /></clipPath>
            <clipPath id={`${uid}-neg`}><rect x="0" y={zeroY} width={width} height={height - zeroY} /></clipPath>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line className="gd-grid-line" x1={pad.l} x2={width - pad.r} y1={model.y(t)} y2={model.y(t)} />
              <text className="gd-cash-label" x={pad.l - 8} y={model.y(t) + 4} textAnchor="end">{formatINRCompact(Math.round(t))}</text>
            </g>
          ))}
          <path className="gd-cash-pos" d={area} clipPath={`url(#${uid}-pos)`} />
          <path className="gd-cash-neg" d={area} clipPath={`url(#${uid}-neg)`} />
          <line className="gd-cash-zero" x1={pad.l} x2={width - pad.r} y1={zeroY} y2={zeroY} />
          <text className="gd-cash-label gd-cash-label-strong" x={width - pad.r} y={zeroY - 6} textAnchor="end">₹0 break-even</text>
          {paybackX !== null && (
            <g>
              <line className="gd-cash-mark" x1={paybackX} x2={paybackX} y1={pad.t} y2={height - pad.b} />
              <circle cx={paybackX} cy={zeroY} r="5" fill="var(--gd-ochre)" />
              <text className="gd-cash-label gd-cash-label-strong" x={paybackX + 6} y={pad.t + 10}>Payback ≈ {paybackYears} yrs</text>
            </g>
          )}
          {inverterYears.map((yr) => {
            const i = rows.findIndex((r) => r.year === yr);
            return (
              <g key={yr}>
                <circle cx={pts[i][0]} cy={pts[i][1]} r="5" fill="var(--gd-coral)" stroke="var(--gd-surface)" strokeWidth="2" />
                <text className="gd-cash-label gd-cash-label-strong" x={pts[i][0]} y={pts[i][1] + 20} textAnchor="middle">Inverter · Yr {yr}</text>
              </g>
            );
          })}
          <path className="gd-cash-line" d={line} />
          {xTicks.map((yr) => (
            <text key={yr} className="gd-cash-label" x={model.x(yr)} y={height - 10} textAnchor="middle">Yr {yr}</text>
          ))}
          {active !== null && (
            <g>
              <line className="gd-line-cursor" x1={pts[active][0]} x2={pts[active][0]} y1={pad.t} y2={height - pad.b} />
              <circle cx={pts[active][0]} cy={pts[active][1]} r="5.5" fill="var(--gd-teal)" stroke="var(--gd-surface)" strokeWidth="2" />
            </g>
          )}
        </svg>
        <div className="gd-cash-zones" aria-hidden="true" style={{ insetInline: `${pad.l}px ${pad.r}px` }}>
          {rows.map((r, i) => (
            <button type="button" tabIndex={-1} key={r.year} onMouseEnter={() => setActive(i)} onClick={() => setActive(i)} />
          ))}
        </div>
        {act && (
          <div className="gd-cash-tip" style={{ insetInlineStart: tipX }} role="status">
            <strong>Year {act.year}</strong>
            <span>Cumulative <b>{formatINR(act.cumulative_cash_flow_inr)}</b></span>
            <span>Net that year <b>{formatINR(act.net_cash_flow_inr)}</b></span>
            <span>Savings <b>{formatINR(act.gross_savings_inr)}</b></span>
            <span>O&amp;M / inverter <b>{formatINR(act.om_and_inverter_inr)}</b></span>
          </div>
        )}
      </div>
      <div className="gd-cash-legend" aria-hidden="true">
        <span><i className="l-line" />Cumulative net cash flow</span>
        <span><i className="l-neg" />Below ₹0 (investment not yet recovered)</span>
        {paybackX !== null && <span><i className="l-mark" />Payback crossing</span>}
      </div>
    </div>
  );
}
