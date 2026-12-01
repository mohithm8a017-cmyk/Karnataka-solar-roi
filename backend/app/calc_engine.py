from __future__ import annotations
from dataclasses import dataclass
import math
from typing import Any, Dict, List, Optional


@dataclass(frozen=True)
class TariffSlab:
  lower_bound_units: float
  upper_bound_units: float
  energy_charge_per_kwh: float
  is_telescopic: bool = False


@dataclass(frozen=True)
class UtilityTariffConfig:
  utility: str
  fixed_charge_per_kw: float
  slabs: List[TariffSlab]
  fppca_charge_per_kwh: float
  pg_surcharge_per_kwh: float
  duty_fraction: float
  duty_on_energy: bool = True
  duty_on_fixed: bool = False
  duty_on_fppca: bool = False
  duty_on_pg: bool = False


@dataclass(frozen=True)
class GruhaJyothiConfig:
  enabled: bool = False
  fy2223_avg_units: float = 0.0
  max_entitlement_cap_units: int = 200
  min_entitlement_units: int = 50
  buffer_fraction: float = 0.10
  subsidy_covers_fixed_charge: bool = True


@dataclass(frozen=True)
class CostTierConfig:
  tier_name: str
  min_kwp_inclusive: float
  max_kwp_exclusive: float
  base_fixed_cost: float
  variable_cost_per_kwp: float


@dataclass(frozen=True)
class SubsidySlabConfig:
  slab_name: str
  min_kwp_inclusive: float
  max_kwp_exclusive: float
  subsidy_rate_per_kw: float
  slab_max_cap: float


@dataclass(frozen=True)
class EngineParams:
  roof_area_sqm_per_kwp: float = 10.0
  annual_degradation_fraction: float = 0.007
  analysis_years: int = 25
  sizing_rounding_step_kwp: float = 0.5
  target_offset_fraction: float = 1.0
  min_system_kwp: float = 1.0
  max_residential_kwp: float = 10.0
  default_sanctioned_load_kw: float = 2.0
  annual_om_cost_fraction: float = 0.01
  inverter_replacement_year: int = 12
  inverter_replacement_cost_fraction: float = 0.15
  discount_rate_npv_fraction: float = 0.08
  cost_range_low_fraction: float = -0.10
  cost_range_high_fraction: float = 0.15
  escalation_conservative: float = 0.0
  escalation_base: float = 0.03
  escalation_optimistic: float = 0.05
  grid_emission_factor_kg_per_kwh: float = 0.727
  cap_system_by_sanctioned_load: bool = False
  md_penalty_multiplier: float = 1.5


def compute_gruha_jyothi_entitlement(gj: GruhaJyothiConfig) -> int:
  raw = math.floor(gj.fy2223_avg_units * (1.0 + gj.buffer_fraction))
  return int(
      min(gj.max_entitlement_cap_units, max(gj.min_entitlement_units, raw))
  )


def compute_energy_charge(units: float, slabs: List[TariffSlab]) -> float:
  if units <= 0:
    return 0.0
  sorted_slabs = sorted(slabs, key=lambda s: s.lower_bound_units)
  if not sorted_slabs[0].is_telescopic:
    applicable_rate = sorted_slabs[-1].energy_charge_per_kwh
    for s in sorted_slabs:
      if s.lower_bound_units <= units <= s.upper_bound_units:
        applicable_rate = s.energy_charge_per_kwh
        break
    return round(units * applicable_rate, 2)

  total = 0.0
  remaining = units
  for s in sorted_slabs:
    if remaining <= 0:
      break
    span = s.upper_bound_units - s.lower_bound_units
    billable_in_slab = min(remaining, span)
    total += billable_in_slab * s.energy_charge_per_kwh
    remaining -= billable_in_slab
  return round(total, 2)


def calculate_monthly_bill(
    units: float,
    sanctioned_load_kw: float,
    tariff: UtilityTariffConfig,
    gj: Optional[GruhaJyothiConfig] = None,
    escalation_factor: float = 1.0,
) -> Dict[str, float]:
  """Forward monthly bill calculator reproducing BESCOM LT-1 billing structure to the paisa."""
  units = max(0.0, float(units))
  fixed_charge = round(sanctioned_load_kw * tariff.fixed_charge_per_kw, 2)

  scaled_slabs = [
      TariffSlab(
          lower_bound_units=s.lower_bound_units,
          upper_bound_units=s.upper_bound_units,
          energy_charge_per_kwh=s.energy_charge_per_kwh * escalation_factor,
          is_telescopic=s.is_telescopic,
      )
      for s in tariff.slabs
  ]
  fppca_rate = tariff.fppca_charge_per_kwh * escalation_factor
  pg_rate = tariff.pg_surcharge_per_kwh * escalation_factor

  def _subtotal_for_units(u: float, include_fixed: bool) -> Dict[str, float]:
    fc = fixed_charge if include_fixed else 0.0
    ec = compute_energy_charge(u, scaled_slabs)
    fppca = round(u * fppca_rate, 2)
    pg = round(u * pg_rate, 2)
    tax_base = (
        (ec if tariff.duty_on_energy else 0.0)
        + (fc if tariff.duty_on_fixed else 0.0)
        + (fppca if tariff.duty_on_fppca else 0.0)
        + (pg if tariff.duty_on_pg else 0.0)
    )
    tax = round(tax_base * tariff.duty_fraction, 2)
    subtotal = round(fc + ec + fppca + pg + tax, 2)
    return {
        "fixed_charge": fc,
        "energy_charge": ec,
        "fppca": fppca,
        "pg_surcharge": pg,
        "tax": tax,
        "subtotal": subtotal,
    }

  gross = _subtotal_for_units(units, include_fixed=True)

  if gj and gj.enabled:
    entitlement = compute_gruha_jyothi_entitlement(gj)
    subsidised_units = min(units, float(entitlement))
    sub_part = _subtotal_for_units(
        subsidised_units, include_fixed=gj.subsidy_covers_fixed_charge
    )
    bill_amount = round(max(0.0, gross["subtotal"] - sub_part["subtotal"]), 2)
    return {
        "units": round(units, 2),
        "entitlement_units": float(entitlement),
        "subsidised_units": round(subsidised_units, 2),
        "chargeable_units": round(max(0.0, units - subsidised_units), 2),
        "fixed_charge": gross["fixed_charge"],
        "energy_charge": gross["energy_charge"],
        "fppca": gross["fppca"],
        "pg_surcharge": gross["pg_surcharge"],
        "tax": gross["tax"],
        "subtotal_1": gross["subtotal"],
        "subtotal_2_subsidy": sub_part["subtotal"],
        "bill_amount": bill_amount,
    }

  return {
      "units": round(units, 2),
      "entitlement_units": 0.0,
      "subsidised_units": 0.0,
      "chargeable_units": round(units, 2),
      "fixed_charge": gross["fixed_charge"],
      "energy_charge": gross["energy_charge"],
      "fppca": gross["fppca"],
      "pg_surcharge": gross["pg_surcharge"],
      "tax": gross["tax"],
      "subtotal_1": gross["subtotal"],
      "subtotal_2_subsidy": 0.0,
      "bill_amount": gross["subtotal"],
  }


def estimate_units_from_bill(
    monthly_bill_inr: float,
    sanctioned_load_kw: float,
    tariff: UtilityTariffConfig,
) -> float:
  """Inverts a non-Gruha-Jyothi monthly bill (INR) to monthly kWh via bisection."""
  fixed_plus_fixed_tax = (
      sanctioned_load_kw
      * tariff.fixed_charge_per_kw
      * (1.0 + (tariff.duty_fraction if tariff.duty_on_fixed else 0.0))
  )
  if monthly_bill_inr <= fixed_plus_fixed_tax:
    return 0.0

  low, high = 0.0, 50000.0
  for _ in range(60):
    mid = 0.5 * (low + high)
    est = calculate_monthly_bill(mid, sanctioned_load_kw, tariff)["bill_amount"]
    if est < monthly_bill_inr:
      low = mid
    else:
      high = mid
  return round(0.5 * (low + high), 1)


def recommend_system_size_kwp(
    monthly_units: float,
    annual_yield_kwh_kwp: float,
    roof_area_sqm: float,
    sanctioned_load_kw: float,
    params: EngineParams,
) -> Dict[str, Any]:
  annual_kwh = monthly_units * 12.0
  uncapped_kwp = (annual_kwh * params.target_offset_fraction) / annual_yield_kwh_kwp
  roof_cap_kwp = roof_area_sqm / params.roof_area_sqm_per_kwp

  limiting_factor = "CONSUMPTION"
  capped_kwp = uncapped_kwp
  is_capped = False

  if roof_cap_kwp < capped_kwp:
    capped_kwp = roof_cap_kwp
    limiting_factor = "ROOF_AREA"
    is_capped = True

  if params.cap_system_by_sanctioned_load and sanctioned_load_kw < capped_kwp:
    capped_kwp = sanctioned_load_kw
    limiting_factor = "SANCTIONED_LOAD"
    is_capped = True

  if capped_kwp > params.max_residential_kwp:
    capped_kwp = params.max_residential_kwp
    limiting_factor = "RESIDENTIAL_CAP_10KWP"
    is_capped = True

  step = params.sizing_rounding_step_kwp
  if is_capped:
    rounded_kwp = math.floor((capped_kwp + 1e-9) / step) * step
  else:
    rounded_kwp = math.floor((capped_kwp / step) + 0.5) * step

  if roof_cap_kwp < params.min_system_kwp:
    recommended_kwp = max(0.0, math.floor((roof_cap_kwp + 1e-9) / step) * step)
    limiting_factor = "ROOF_TOO_SMALL"
  else:
    recommended_kwp = max(params.min_system_kwp, rounded_kwp)

  return {
      "recommended_kwp": round(recommended_kwp, 2),
      "uncapped_kwp": round(uncapped_kwp, 2),
      "roof_cap_kwp": round(roof_cap_kwp, 2),
      "limiting_factor": limiting_factor,
  }


def calculate_capex(
    system_kwp: float,
    tiers: List[CostTierConfig],
    params: EngineParams,
) -> Dict[str, Any]:
  if system_kwp <= 0:
    return {
        "gross_cost": 0.0,
        "cost_low": 0.0,
        "cost_high": 0.0,
        "tier_name": "N/A",
    }

  sorted_tiers = sorted(tiers, key=lambda t: t.min_kwp_inclusive)
  chosen = sorted_tiers[-1]
  for t in sorted_tiers:
    if t.min_kwp_inclusive <= system_kwp < t.max_kwp_exclusive:
      chosen = t
      break

  gross = round(
      chosen.base_fixed_cost + chosen.variable_cost_per_kwp * system_kwp, 2
  )
  low = round(gross * (1.0 + params.cost_range_low_fraction), 2)
  high = round(gross * (1.0 + params.cost_range_high_fraction), 2)
  return {
      "gross_cost": gross,
      "cost_low": low,
      "cost_high": high,
      "tier_name": chosen.tier_name,
  }


def calculate_subsidy(
    system_kwp: float,
    slabs: List[SubsidySlabConfig],
    apply_subsidy: bool = True,
) -> float:
  if not apply_subsidy or system_kwp <= 0:
    return 0.0

  total_subsidy = 0.0
  for s in sorted(slabs, key=lambda x: x.min_kwp_inclusive):
    if system_kwp > s.min_kwp_inclusive:
      kw_in_slab = min(system_kwp, s.max_kwp_exclusive) - s.min_kwp_inclusive
      slab_amt = min(s.slab_max_cap, kw_in_slab * s.subsidy_rate_per_kw)
      total_subsidy += max(0.0, slab_amt)
  return round(total_subsidy, 2)


def select_export_tariff(
    system_kwp: float,
    apply_subsidy: bool,
    export_rates: Dict[str, float],
) -> float:
  if not apply_subsidy:
    return export_rates.get("domestic_non_subsidy", 3.89)
  if system_kwp <= 2.0:
    return export_rates.get("pmsg_1_to_2_kw", 1.96)
  if system_kwp <= 3.0:
    return export_rates.get("pmsg_2_to_3_kw", 2.14)
  return export_rates.get("pmsg_above_3_kw", 2.58)


def simulate_annual_solar_savings(
    monthly_consumption_kwh: float,
    annual_generation_kwh: float,
    monthly_shares: List[float],
    sanctioned_load_kw: float,
    tariff: UtilityTariffConfig,
    export_rate_per_kwh: float,
    gj: Optional[GruhaJyothiConfig] = None,
    escalation_factor: float = 1.0,
) -> Dict[str, float]:
  baseline_bill_yr = 0.0
  post_solar_bill_yr = 0.0
  export_income_yr = 0.0
  total_exported_kwh = 0.0

  for share in monthly_shares:
    gen_m = annual_generation_kwh * share
    base_m = calculate_monthly_bill(
        monthly_consumption_kwh,
        sanctioned_load_kw,
        tariff,
        gj=gj,
        escalation_factor=escalation_factor,
    )["bill_amount"]
    baseline_bill_yr += base_m

    if monthly_consumption_kwh >= gen_m:
      net_import = monthly_consumption_kwh - gen_m
      post_m = calculate_monthly_bill(
          net_import,
          sanctioned_load_kw,
          tariff,
          gj=gj,
          escalation_factor=escalation_factor,
      )["bill_amount"]
      post_solar_bill_yr += post_m
    else:
      post_m = calculate_monthly_bill(
          0.0,
          sanctioned_load_kw,
          tariff,
          gj=gj,
          escalation_factor=escalation_factor,
      )["bill_amount"]
      post_solar_bill_yr += post_m
      surplus = gen_m - monthly_consumption_kwh
      total_exported_kwh += surplus
      export_income_yr += surplus * export_rate_per_kwh

  gross_savings = (baseline_bill_yr - post_solar_bill_yr) + export_income_yr
  return {
      "baseline_bill_yr": round(baseline_bill_yr, 2),
      "post_solar_bill_yr": round(post_solar_bill_yr, 2),
      "export_income_yr": round(export_income_yr, 2),
      "total_exported_kwh": round(total_exported_kwh, 2),
      "gross_savings_yr": round(gross_savings, 2),
  }


def compute_npv(rate: float, cash_flows: List[float]) -> float:
  return sum(cf / ((1.0 + rate) ** t) for t, cf in enumerate(cash_flows))


def compute_irr(cash_flows: List[float]) -> Optional[float]:
  if not cash_flows or cash_flows[0] >= 0:
    return None
  if sum(cash_flows[1:]) <= abs(cash_flows[0]):
    return None

  low, high = -0.50, 5.0
  for _ in range(100):
    mid = 0.5 * (low + high)
    val = compute_npv(mid, cash_flows)
    if abs(val) < 1e-6:
      return round(mid, 4)
    if val > 0:
      low = mid
    else:
      high = mid
  return round(0.5 * (low + high), 4)


def run_scenario_projection(
    system_kwp: float,
    net_cost: float,
    gross_cost: float,
    annual_yield_kwh_kwp: float,
    monthly_consumption_kwh: float,
    monthly_shares: List[float],
    sanctioned_load_kw: float,
    tariff: UtilityTariffConfig,
    export_rate_per_kwh: float,
    escalation_rate: float,
    params: EngineParams,
    gj: Optional[GruhaJyothiConfig] = None,
) -> Dict[str, Any]:
  gen_year1 = system_kwp * annual_yield_kwh_kwp
  cash_flows = [-net_cost]
  cumulative = [-net_cost]
  yearly_rows = []
  payback_year: Optional[float] = None
  total_kwh_25yr = 0.0

  for year in range(1, params.analysis_years + 1):
    deg_factor = (1.0 - params.annual_degradation_fraction) ** (year - 1)
    gen_t = gen_year1 * deg_factor
    total_kwh_25yr += gen_t

    esc_factor = (1.0 + escalation_rate) ** (year - 1)
    sim = simulate_annual_solar_savings(
        monthly_consumption_kwh=monthly_consumption_kwh,
        annual_generation_kwh=gen_t,
        monthly_shares=monthly_shares,
        sanctioned_load_kw=sanctioned_load_kw,
        tariff=tariff,
        export_rate_per_kwh=export_rate_per_kwh,
        gj=gj,
        escalation_factor=esc_factor,
    )

    om_cost = gross_cost * params.annual_om_cost_fraction
    inv_cost = (
        gross_cost * params.inverter_replacement_cost_fraction
        if year == params.inverter_replacement_year
        else 0.0
    )
    net_cf = round(sim["gross_savings_yr"] - om_cost - inv_cost, 2)
    prev_cum = cumulative[-1]
    new_cum = round(prev_cum + net_cf, 2)

    if payback_year is None and new_cum >= 0 and net_cf > 0:
      fraction_of_year = abs(prev_cum) / net_cf
      payback_year = round((year - 1) + fraction_of_year, 1)

    cash_flows.append(net_cf)
    cumulative.append(new_cum)
    yearly_rows.append({
        "year": year,
        "generation_kwh": round(gen_t, 1),
        "gross_savings_inr": sim["gross_savings_yr"],
        "om_and_inverter_inr": round(om_cost + inv_cost, 2),
        "net_cash_flow_inr": net_cf,
        "cumulative_cash_flow_inr": new_cum,
    })

  npv_val = round(compute_npv(params.discount_rate_npv_fraction, cash_flows), 2)
  irr_val = compute_irr(cash_flows)
  net_25yr_savings = round(sum(cash_flows[1:]), 2)
  co2_avoided_kg_25yr = round(
      total_kwh_25yr * params.grid_emission_factor_kg_per_kwh, 1
  )

  return {
      "escalation_rate": escalation_rate,
      "first_year_savings_inr": (
          yearly_rows[0]["net_cash_flow_inr"] if yearly_rows else 0.0
      ),
      "payback_years": payback_year,
      "npv_inr": npv_val,
      "irr_fraction": irr_val,
      "twenty_five_year_net_savings_inr": net_25yr_savings,
      "twenty_five_year_kwh": round(total_kwh_25yr, 1),
      "twenty_five_year_co2_kg": co2_avoided_kg_25yr,
      "yearly_cash_flows": yearly_rows,
  }


def calculate_rooftop_solar_roi(
    district_id: str,
    district_name: str,
    discom: str,
    climate_zone: str,
    annual_yield_kwh_kwp: float,
    monthly_shares: List[float],
    tariff: UtilityTariffConfig,
    cost_tiers: List[CostTierConfig],
    subsidy_slabs: List[SubsidySlabConfig],
    export_rates: Dict[str, float],
    params: EngineParams,
    monthly_bill_inr: Optional[float] = None,
    monthly_units_kwh: Optional[float] = None,
    roof_area_sqm: float = 50.0,
    sanctioned_load_kw: Optional[float] = None,
    apply_subsidy: bool = True,
    gj: Optional[GruhaJyothiConfig] = None,
) -> Dict[str, Any]:
  if sanctioned_load_kw and sanctioned_load_kw > 0:
    sanc_load = float(sanctioned_load_kw)
  elif monthly_bill_inr and monthly_bill_inr > 0:
    sanc_load = float(
        min(
            10.0,
            max(
                params.default_sanctioned_load_kw,
                round(monthly_bill_inr / 900.0),
            ),
        )
    )
  elif monthly_units_kwh and monthly_units_kwh > 0:
    sanc_load = float(
        min(
            10.0,
            max(
                params.default_sanctioned_load_kw,
                round(monthly_units_kwh / 140.0),
            ),
        )
    )
  else:
    sanc_load = params.default_sanctioned_load_kw

  warnings: List[str] = []
  if gj and gj.enabled:
    warnings.append(
        "Gruha Jyothi interaction with rooftop net metering is currently an unverified working assumption. Verify with your ESCOM subdivision."
    )

  if monthly_units_kwh is not None and monthly_units_kwh >= 0:
    est_monthly_units = float(monthly_units_kwh)
    est_monthly_bill = calculate_monthly_bill(
        est_monthly_units, sanc_load, tariff, gj=gj
    )["bill_amount"]
  elif monthly_bill_inr is not None and monthly_bill_inr >= 0:
    if gj and gj.enabled:
      warnings.append(
          "You selected Gruha Jyothi but entered a rupee bill instead of monthly units. Inferring units from a subsidized bill can underestimate system size."
      )
    est_monthly_bill = float(monthly_bill_inr)
    est_monthly_units = estimate_units_from_bill(
        est_monthly_bill, sanc_load, tariff
    )
  else:
    raise ValueError(
        "Either monthly_bill_inr or monthly_units_kwh must be provided."
    )

  sizing = recommend_system_size_kwp(
      monthly_units=est_monthly_units,
      annual_yield_kwh_kwp=annual_yield_kwh_kwp,
      roof_area_sqm=roof_area_sqm,
      sanctioned_load_kw=sanc_load,
      params=params,
  )
  rec_kwp = sizing["recommended_kwp"]

  if sizing["limiting_factor"] == "ROOF_AREA":
    warnings.append(
        f"Recommended size capped at {rec_kwp} kWp by your available roof area ({roof_area_sqm} sq.m at 10 sq.m/kWp)."
    )
  elif sizing["limiting_factor"] == "ROOF_TOO_SMALL":
    warnings.append(
        f"Available roof area ({roof_area_sqm} sq.m) is below the 10 sq.m needed for a minimum 1 kWp system."
    )

  capex = calculate_capex(rec_kwp, cost_tiers, params)
  subsidy = calculate_subsidy(rec_kwp, subsidy_slabs, apply_subsidy=apply_subsidy)
  net_cost = round(max(0.0, capex["gross_cost"] - subsidy), 2)
  export_rate = select_export_tariff(rec_kwp, apply_subsidy, export_rates)

  scenarios = {}
  for key, esc in [
      ("conservative", params.escalation_conservative),
      ("expected", params.escalation_base),
      ("optimistic", params.escalation_optimistic),
  ]:
    scenarios[key] = run_scenario_projection(
        system_kwp=rec_kwp,
        net_cost=net_cost,
        gross_cost=capex["gross_cost"],
        annual_yield_kwh_kwp=annual_yield_kwh_kwp,
        monthly_consumption_kwh=est_monthly_units,
        monthly_shares=monthly_shares,
        sanctioned_load_kw=sanc_load,
        tariff=tariff,
        export_rate_per_kwh=export_rate,
        escalation_rate=esc,
        params=params,
        gj=gj,
    )

  year1_kwh = round(rec_kwp * annual_yield_kwh_kwp, 1)
  year1_co2_kg = round(year1_kwh * params.grid_emission_factor_kg_per_kwh, 1)

  return {
      "district_id": district_id,
      "district_name": district_name,
      "discom": discom,
      "climate_zone": climate_zone,
      "estimated_monthly_units_kwh": round(est_monthly_units, 1),
      "estimated_monthly_bill_inr": round(est_monthly_bill, 2),
      "sanctioned_load_kw": sanc_load,
      "recommended_kwp": rec_kwp,
      "uncapped_kwp": sizing["uncapped_kwp"],
      "roof_cap_kwp": sizing["roof_cap_kwp"],
      "limiting_factor": sizing["limiting_factor"],
      "gross_cost_inr": capex["gross_cost"],
      "cost_range_low_inr": capex["cost_low"],
      "cost_range_high_inr": capex["cost_high"],
      "subsidy_inr": subsidy,
      "net_cost_inr": net_cost,
      "export_rate_per_kwh": export_rate,
      "annual_yield_kwh_kwp": annual_yield_kwh_kwp,
      "year1_kwh_generated": year1_kwh,
      "year1_co2_avoided_kg": year1_co2_kg,
      "scenarios": scenarios,
      "warnings": warnings,
      "disclaimer": "Estimates only, not financial advice. Verify tariffs, net-metering eligibility, and installer quotes before investing.",
  }