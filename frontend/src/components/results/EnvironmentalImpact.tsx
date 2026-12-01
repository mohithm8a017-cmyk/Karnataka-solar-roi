import { Leaf } from "lucide-react";
import type { CalculationResult, ScenarioResult } from "@/lib/api";
import { formatKg, formatKwh, formatTonnes } from "@/lib/format";

/** SDG 7 / SDG 13 panel — every number is straight from the backend response. */
export function EnvironmentalImpact({ result, scenario }: { result: CalculationResult; scenario: ScenarioResult }) {
  return (
    <section className="gd-env" data-gd-enter aria-labelledby="env-h">
      <div className="gd-sdg" aria-label="Supports UN Sustainable Development Goals 7 and 13">
        <span>SDG 7 · Affordable &amp; Clean Energy</span>
        <span>SDG 13 · Climate Action</span>
      </div>
      <h2 id="env-h"><Leaf aria-hidden="true" className="gd-inline-icon" style={{ inlineSize: 24, blockSize: 24 }} />Your environmental impact</h2>
      <dl className="gd-env-grid">
        <div><dt>Year-1 clean electricity</dt><dd>{formatKwh(result.year1_kwh_generated)}</dd></div>
        <div><dt>Year-1 CO₂ avoided</dt><dd>{formatKg(result.year1_co2_avoided_kg)}</dd></div>
        <div><dt>25-year generation</dt><dd>{formatKwh(scenario.twenty_five_year_kwh)}</dd></div>
        <div>
          <dt>25-year CO₂ avoided</dt>
          <dd>{formatTonnes(scenario.twenty_five_year_co2_kg)} <small>({formatKg(scenario.twenty_five_year_co2_kg)})</small></dd>
        </div>
      </dl>
      <p>Modelled from PVGIS-ERA5 yield and the engine’s grid emission factor. See the source panel for that factor’s verification status.</p>
    </section>
  );
}
