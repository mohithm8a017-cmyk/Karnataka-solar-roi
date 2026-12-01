import type { YearlyCashFlow } from "@/lib/api";
import { formatINR, formatInt } from "@/lib/format";

export function CashFlowTable({ rows, paybackYears, inverterYears }: { rows: YearlyCashFlow[]; paybackYears: number | null; inverterYears: number[] }) {
  const paybackRow = paybackYears !== null ? Math.ceil(paybackYears) : null;
  return (
    <div className="gd-table-wrap gd-scroll-y" tabIndex={0} role="region" aria-label="Year-by-year cash flow table (scrollable)">
      <table>
        <caption className="gd-sr">Twenty-five year cash-flow projection for the selected scenario</caption>
        <thead>
          <tr>
            <th scope="col">Year</th>
            <th scope="col">Generation (kWh)</th>
            <th scope="col">Gross savings</th>
            <th scope="col">O&amp;M and inverter</th>
            <th scope="col">Net cash flow</th>
            <th scope="col">Cumulative</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.year} data-flag={inverterYears.includes(r.year) ? "inverter" : undefined} data-payback={r.year === paybackRow || undefined}>
              <th scope="row">
                {r.year}
                {inverterYears.includes(r.year) && <span className="gd-sr"> (inverter replacement)</span>}
                {r.year === paybackRow && <span className="gd-sr"> (payback reached)</span>}
              </th>
              <td>{formatInt(r.generation_kwh)}</td>
              <td>{formatINR(r.gross_savings_inr)}</td>
              <td>{formatINR(r.om_and_inverter_inr)}</td>
              <td data-neg={r.net_cash_flow_inr < 0 || undefined}>{formatINR(r.net_cash_flow_inr)}</td>
              <td data-neg={r.cumulative_cash_flow_inr < 0 || undefined}>{formatINR(r.cumulative_cash_flow_inr)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
