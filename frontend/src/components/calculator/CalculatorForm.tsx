"use client";

mport { Calculator, House, Lightning, MapPin, SpinnerGap, Warning } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Notice } from "@/components/ui/notice";
import { useDistricts } from "@/hooks/use-districts";
import { api, describeError, type CalculateRequest, type District } from "@/lib/api";
import { loadInputs, saveInputs } from "@/lib/calc-inputs";
import { parseNum, PINCODE_RE } from "@/lib/validation";
import { DistrictSelector } from "./DistrictSelector";
import { GruhaJyothiNotice, GruhaJyothiToggle } from "./GruhaJyothiToggle";
import { PincodeStatus, usePincodeLookup } from "./PincodeLookup";
import { RoofHelper } from "./RoofAreaInput";

type Mode = "district" | "pincode";

interface Preset {
  key: string;
  label: string;
  icon: typeof Home;
  gruha: boolean;
  bill?: string;
  units?: string;
  fyAvg?: string;
  roof: string;
}

/** Illustrative inputs only — they fill the form; they are never calculation results. */
const PRESETS: Preset[] = [
   { key: "2bhk", label: "2BHK Home (₹2,500/month)", icon: House, gruha: false, bill: "2500", roof: "30" },
  { key: "3bhk", label: "3BHK Villa (₹5,500/month)", icon: House, gruha: false, bill: "5500", roof: "60" },
  { key: "gj", label: "Gruha Jyothi Household", icon: Lightning, gruha: true, units: "150", fyAvg: "120", roof: "30" },
];

type Errors = Partial<Record<"location" | "bill" | "units" | "fyAvg" | "roof" | "load", string>>;

export function CalculatorForm({ initialDistrictId, initialDistricts = [] }: { initialDistrictId?: string; initialDistricts?: District[] }) {
  const router = useRouter();
  const uid = useId();
  const { districts, loading: districtsLoading, failed: districtsFailed, retry } = useDistricts(initialDistricts);

  const [mode, setMode] = useState<Mode>("district");
  const [districtId, setDistrictId] = useState(initialDistrictId ?? "");
  const [pincode, setPincode] = useState("");
  const [gruha, setGruha] = useState(false);
  const [bill, setBill] = useState("");
  const [units, setUnits] = useState("");
  const [fyAvg, setFyAvg] = useState("");
  const [roof, setRoof] = useState("");
  const [load, setLoad] = useState("");
  const [subsidy, setSubsidy] = useState(true);
  const [presetNote, setPresetNote] = useState<string | null>(null);

  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const guard = useRef(false);
  const errorRef = useRef<HTMLDivElement>(null);

  const pin = usePincodeLookup(pincode, mode === "pincode");

  // Restore inputs when arriving from "Edit inputs" (?edit=<calculation id>).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const editId = params.get("edit");
    const district = params.get("district");
    if (editId) {
      const saved = loadInputs(editId);
      if (saved) {
        setMode(saved.mode);
        setDistrictId(saved.districtId);
        setPincode(saved.pincode);
        setGruha(saved.gruha);
        setBill(saved.bill);
        setUnits(saved.units);
        setFyAvg(saved.fyAvg);
        setRoof(saved.roof);
        setLoad(saved.load);
        setSubsidy(saved.subsidy);
        return;
      }
    }
    if (district) setDistrictId(district);
  }, []);

  const applyPreset = (p: Preset) => {
    setGruha(p.gruha);
    if (p.bill) setBill(p.bill);
    if (p.units) setUnits(p.units);
    if (p.fyAvg) setFyAvg(p.fyAvg);
    setRoof(p.roof);
    setErrors({});
    setPresetNote(`“${p.label}” filled illustrative inputs. Adjust them to match your home — nothing has been calculated yet.`);
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (mode === "district") {
      if (!districtId || !districts.some((d) => d.district_id === districtId)) e.location = "Choose your Karnataka district.";
    } else if (!PINCODE_RE.test(pincode)) {
      e.location = "Enter a valid 6-digit Karnataka pincode (56xxxx–59xxxx).";
    } else if (pin.kind === "loading") {
      e.location = "Still looking up your pincode — one moment.";
    } else if (pin.kind !== "found") {
      e.location = "This pincode could not be matched to a district. Check the digits or choose your district instead.";
    }
    if (gruha) {
      const u = parseNum(units);
      if (u === null || Number.isNaN(u) || u < 0 || u > 50000) e.units = "Enter monthly units consumed, between 0 and 50,000 kWh.";
      const f = parseNum(fyAvg);
      if (f === null || Number.isNaN(f) || f <= 0 || f > 1000) e.fyAvg = "Enter your FY 2022–23 average monthly units (above 0, up to 1,000).";
    } else {
      const b = parseNum(bill);
      if (b === null || Number.isNaN(b) || b < 0 || b > 500000) e.bill = "Enter your average monthly bill in ₹, between 0 and 5,00,000.";
    }
    const r = parseNum(roof);
    if (r === null || Number.isNaN(r) || r <= 0 || r > 10000) e.roof = "Enter shadow-free roof area above 0 and up to 10,000 sq. m.";
    const l = parseNum(load);
    if (l !== null && (Number.isNaN(l) || l <= 0 || l > 1000)) e.load = "Sanctioned load must be above 0 and up to 1,000 kW — or leave it blank.";
    return e;
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (guard.current) return;
    setSubmitError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
      return;
    }
    guard.current = true;
    setSubmitting(true);
    const body: CalculateRequest = {
      roof_area_sqm: Number(roof),
      sanctioned_load_kw: parseNum(load),
      apply_subsidy: subsidy,
      gruha_jyothi_enabled: gruha,
      ...(mode === "district" ? { district_id: districtId } : { pincode }),
      ...(gruha
        ? { monthly_units_kwh: Number(units), fy2223_avg_units: Number(fyAvg), monthly_bill_inr: null }
        : { monthly_bill_inr: Number(bill), monthly_units_kwh: null }),
    };
    try {
      const result = await api.calculate(body);
      saveInputs(result.calculation_id, { mode, districtId, pincode, gruha, bill, units, fyAvg, roof, load, subsidy });
      router.push(`/results/${result.calculation_id}`);
    } catch (err) {
      setSubmitError(describeError(err, "The calculation could not be completed. Please check your inputs and try again."));
      requestAnimationFrame(() => errorRef.current?.focus());
      guard.current = false;
      setSubmitting(false);
    }
  };

  const f = (name: string) => `${uid}-${name}`;
  const err = (k: keyof Errors) => errors[k];
  const roofNum = parseNum(roof);
  const selectedDistrict = districts.find((d) => d.district_id === districtId);

  return (
    <form className="gd-form" onSubmit={onSubmit} noValidate aria-busy={submitting}>
      <div className="gd-field">
        <span className="gd-label" id={f("pc-label")}>Try an illustrative home <small>(fills the form — not a result)</small></span>
        <div className="gd-chips" role="group" aria-labelledby={f("pc-label")}>
          {PRESETS.map((p) => (
            <button type="button" key={p.key} className="gd-chip-btn" onClick={() => applyPreset(p)}>
              <p.icon aria-hidden="true" />{p.label}
            </button>
          ))}
        </div>
        {presetNote && <p className="gd-hint" role="status">{presetNote}</p>}
      </div>

      <div className="gd-field">
        <span className="gd-label" id={f("loc-label")}>Where is your rooftop?</span>
        <div className="gd-seg gd-seg-full" role="radiogroup" aria-labelledby={f("loc-label")}>
          {(["district", "pincode"] as const).map((m) => (
            <button type="button" role="radio" key={m} aria-checked={mode === m} onClick={() => { setMode(m); setErrors((x) => ({ ...x, location: undefined })); }}>
              {m === "district" ? "Select district" : "Enter pincode"}
            </button>
          ))}
        </div>
        {mode === "district" ? (
          <>
            <label className="gd-sr" htmlFor={f("district")}>Karnataka district</label>
            <DistrictSelector id={f("district")} districts={districts} value={districtId} onChange={(v) => { setDistrictId(v); setErrors((x) => ({ ...x, location: undefined })); }} invalid={!!err("location")} describedBy={f("loc-msg")} />
            {districtsLoading && <p className="gd-hint" role="status">Loading districts…</p>}
            {districtsFailed && (
              <p className="gd-field-status" data-state="bad">
                <TriangleAlert aria-hidden="true" />
                <span>Could not load districts. <button type="button" className="gd-row-btn" onClick={retry}>Retry</button> or enter your pincode.</span>
              </p>
            )}
            {selectedDistrict && (
              <p className="gd-field-status" data-state="ok" id={f("loc-msg")}>
                <MapPin aria-hidden="true" />
                <span><b>{selectedDistrict.discom}</b> · {selectedDistrict.climate_zone} · <b>{selectedDistrict.annual_yield_kwh_kwp} kWh/kWp/yr</b></span>
              </p>
            )}
            {selectedDistrict?.district_id === "vijayanagara" && (
              <p className="gd-hint">Pincode records for Vijayanagara may map to Ballari because the India Post directory predates the district split.</p>
            )}
          </>
        ) : (
          <>
            <label className="gd-sr" htmlFor={f("pin")}>Karnataka pincode</label>
            <input id={f("pin")} className="gd-input" inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="e.g. 560038" value={pincode}
              aria-invalid={!!err("location") || undefined} aria-describedby={f("loc-msg")}
              onChange={(e) => { setPincode(e.target.value.replace(/\D/g, "").slice(0, 6)); setErrors((x) => ({ ...x, location: undefined })); }} />
            <PincodeStatus id={f("loc-msg")} state={pin} />
            <p className="gd-hint">Our pincode list covers 1,335 pincodes across 30 districts; Vijayanagara pincodes may resolve to Ballari. If yours isn’t found, select your district.</p>
          </>
        )}
        {err("location") && <p className="gd-error" role="alert"><TriangleAlert aria-hidden="true" />{err("location")}</p>}
      </div>

      <GruhaJyothiToggle id={f("gj")} checked={gruha} onChange={(v) => { setGruha(v); setErrors({}); }} />
      {gruha && <GruhaJyothiNotice />}

      <div className="gd-fields">
        {gruha ? (
          <>
            <div className="gd-field">
              <label className="gd-label" htmlFor={f("units")}>Monthly units consumed</label>
              <div className="gd-input-affix" data-suffix>
                <input id={f("units")} className="gd-input" type="number" inputMode="decimal" min={0} max={50000} step="any" placeholder="e.g. 150" value={units}
                  aria-invalid={!!err("units") || undefined} aria-describedby={f("units-msg")} onChange={(e) => setUnits(e.target.value)} />
                <span className="gd-suffix">kWh</span>
              </div>
              <p className="gd-hint" id={f("units-msg")}>Average units from your electricity bill (not the ₹ amount).</p>
              {err("units") && <p className="gd-error" role="alert"><TriangleAlert aria-hidden="true" />{err("units")}</p>}
            </div>
            <div className="gd-field">
              <label className="gd-label" htmlFor={f("fy")}>FY 2022–23 average units</label>
              <div className="gd-input-affix" data-suffix>
                <input id={f("fy")} className="gd-input" type="number" inputMode="decimal" min={0} max={1000} step="any" placeholder="e.g. 120" value={fyAvg}
                  aria-invalid={!!err("fyAvg") || undefined} aria-describedby={f("fy-msg")} onChange={(e) => setFyAvg(e.target.value)} />
                <span className="gd-suffix">kWh</span>
              </div>
              <p className="gd-hint" id={f("fy-msg")}>Used for your free-unit entitlement: FY 2022–23 average × 1.10, minimum 50 units.</p>
              {err("fyAvg") && <p className="gd-error" role="alert"><TriangleAlert aria-hidden="true" />{err("fyAvg")}</p>}
            </div>
          </>
        ) : (
          <div className="gd-field">
            <label className="gd-label" htmlFor={f("bill")}>Average monthly electricity bill</label>
            <div className="gd-input-affix">
              <span aria-hidden="true">₹</span>
              <input id={f("bill")} className="gd-input" type="number" inputMode="decimal" min={0} max={500000} step="any" placeholder="e.g. 2500" value={bill}
                aria-invalid={!!err("bill") || undefined} aria-describedby={f("bill-msg")} onChange={(e) => setBill(e.target.value)} />
            </div>
            <p className="gd-hint" id={f("bill-msg")}>Average of recent bills, in rupees per month.</p>
            {err("bill") && <p className="gd-error" role="alert"><TriangleAlert aria-hidden="true" />{err("bill")}</p>}
          </div>
        )}

        <div className="gd-field">
          <label className="gd-label" htmlFor={f("roof")}>Shadow-free roof area</label>
          <div className="gd-input-affix" data-suffix>
            <input id={f("roof")} className="gd-input" type="number" inputMode="decimal" min={0} max={10000} step="any" placeholder="e.g. 40" value={roof}
              aria-invalid={!!err("roof") || undefined} aria-describedby={f("roof-msg")} onChange={(e) => setRoof(e.target.value)} />
            <span className="gd-suffix">sq. m</span>
          </div>
          <div id={f("roof-msg")}><RoofHelper sqm={roofNum !== null && !Number.isNaN(roofNum) ? roofNum : null} /></div>
          {err("roof") && <p className="gd-error" role="alert"><TriangleAlert aria-hidden="true" />{err("roof")}</p>}
        </div>

        <div className="gd-field">
          <label className="gd-label" htmlFor={f("load")}>Sanctioned load <small>(optional)</small></label>
          <div className="gd-input-affix" data-suffix>
            <input id={f("load")} className="gd-input" type="number" inputMode="decimal" min={0} max={1000} step="any" placeholder="Leave blank if unknown" value={load}
              aria-invalid={!!err("load") || undefined} aria-describedby={f("load-msg")} onChange={(e) => setLoad(e.target.value)} />
            <span className="gd-suffix">kW</span>
          </div>
          <p className="gd-hint" id={f("load-msg")}>Printed on your bill. It limits system size and sets fixed charges; blank lets the engine estimate it.</p>
          {err("load") && <p className="gd-error" role="alert"><TriangleAlert aria-hidden="true" />{err("load")}</p>}
        </div>
      </div>

      <label className="gd-check">
        <input type="checkbox" checked={subsidy} onChange={(e) => setSubsidy(e.target.checked)} />
        <span>
          <b>Include PM Surya Ghar subsidy</b> (up to ₹78,000).
          <span className="gd-hint" style={{ display: "block" }}>Requires DCR (domestic-content) modules and approval — eligibility is not guaranteed. Karnataka adds no state top-up.</span>
        </span>
      </label>

      {submitError && (
        <div ref={errorRef} tabIndex={-1}>
          <Notice tone="danger" role="alert">{submitError}</Notice>
        </div>
      )}

      <div className="gd-calc-actions">
        <button type="submit" className="gd-primary gd-primary-lg gd-block" disabled={submitting} aria-disabled={submitting}>
          {submitting ? <><Loader2 aria-hidden="true" className="gd-spin" />Calculating…</> : <><Calculator aria-hidden="true" />Calculate My Solar ROI</>}
        </button>
        <p className="gd-hint" style={{ textAlign: "center" }}><b>Estimates only, not financial advice.</b></p>
      </div>
    </form>
  );
}
