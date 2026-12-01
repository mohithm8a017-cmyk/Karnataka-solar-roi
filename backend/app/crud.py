from datetime import date, datetime
from typing import Optional
from sqlalchemy import or_
from sqlalchemy.orm import Session

from . import models, schemas
from .calc_engine import (
    UtilityTariffConfig,
    TariffSlab,
    CostTierConfig,
    SubsidySlabConfig,
    EngineParams,
    GruhaJyothiConfig,
    calculate_rooftop_solar_roi,
)


def _is_effective(model_cls, ref_date: date):
    return (
        model_cls.valid_from <= ref_date,
        or_(model_cls.valid_to.is_(None), model_cls.valid_to >= ref_date),
    )


def resolve_district(
    db: Session, district_id: Optional[str], pincode: Optional[str]
) -> Optional[models.District]:
    if district_id:
        d = db.query(models.District).filter(models.District.district_id == district_id.strip().lower()).first()
        if d:
            return d
    if pincode:
        pin = db.query(models.Pincode).filter(models.Pincode.pincode == pincode.strip()).first()
        if pin:
            return db.query(models.District).filter(models.District.district_id == pin.district_id).first()
    return None


def load_engine_params(db: Session) -> EngineParams:
    rows = db.query(models.EngineDefault).all()
    m = {r.parameter_name: r.value for r in rows}

    def _f(key: str, default: float) -> float:
        try:
            return float(m[key]) if key in m else default
        except (ValueError, TypeError):
            return default

    def _i(key: str, default: int) -> int:
        try:
            return int(float(m[key])) if key in m else default
        except (ValueError, TypeError):
            return default

    def _b(key: str, default: bool) -> bool:
        if key not in m:
            return default
        return str(m[key]).strip().upper() in ("TRUE", "1", "YES")

    return EngineParams(
        roof_area_sqm_per_kwp=_f("roof_area_sqm_per_kwp", 10.0),
        annual_degradation_fraction=_f("annual_degradation_fraction", 0.007),
        analysis_years=_i("analysis_years", 25),
        sizing_rounding_step_kwp=_f("sizing_rounding_step_kwp", 0.5),
        target_offset_fraction=_f("target_offset_fraction", 1.0),
        min_system_kwp=_f("min_system_kwp", 1.0),
        max_residential_kwp=_f("max_residential_kwp", 10.0),
        default_sanctioned_load_kw=_f("default_sanctioned_load_kw", 2.0),
        annual_om_cost_fraction=_f("annual_om_cost_fraction", 0.01),
        inverter_replacement_year=_i("inverter_replacement_year", 12),
        inverter_replacement_cost_fraction=_f("inverter_replacement_cost_fraction", 0.15),
        discount_rate_npv_fraction=_f("discount_rate_npv_fraction", 0.08),
        cost_range_low_fraction=_f("cost_range_low_fraction", -0.10),
        cost_range_high_fraction=_f("cost_range_high_fraction", 0.15),
        escalation_conservative=_f("tariff_escalation_conservative_fraction", 0.0),
        escalation_base=_f("tariff_escalation_base_fraction", 0.03),
        escalation_optimistic=_f("tariff_escalation_optimistic_fraction", 0.05),
        grid_emission_factor_kg_per_kwh=_f("grid_emission_factor", 0.727),
        cap_system_by_sanctioned_load=_b("cap_system_by_sanctioned_load", False),
        md_penalty_multiplier=_f("md_penalty_multiplier", 1.5),
    )


def build_tariff_config(db: Session, utility: str, ref_date: date) -> UtilityTariffConfig:
    fc = (
        db.query(models.DiscomFixedCharge)
        .filter(models.DiscomFixedCharge.utility == utility, *_is_effective(models.DiscomFixedCharge, ref_date))
        .first()
    )
    if not fc:
        fc = db.query(models.DiscomFixedCharge).filter(models.DiscomFixedCharge.utility == utility).first()

    tariff_rows = (
        db.query(models.DiscomEnergyTariff)
        .filter(models.DiscomEnergyTariff.utility == utility, *_is_effective(models.DiscomEnergyTariff, ref_date))
        .all()
    )
    if not tariff_rows:
        tariff_rows = db.query(models.DiscomEnergyTariff).filter(models.DiscomEnergyTariff.utility == utility).all()

    surcharge = (
        db.query(models.FppcaSurcharge)
        .filter(models.FppcaSurcharge.utility == utility, *_is_effective(models.FppcaSurcharge, ref_date))
        .first()
    )
    if not surcharge:
        surcharge = db.query(models.FppcaSurcharge).filter(models.FppcaSurcharge.utility == utility).first()

    if not fc or not tariff_rows or not surcharge:
        raise ValueError(f"Missing tariff configuration for utility {utility}")

    slabs = [
        TariffSlab(
            lower_bound_units=r.lower_bound_units,
            upper_bound_units=r.upper_bound_units,
            energy_charge_per_kwh=r.energy_charge_per_kwh,
            is_telescopic=r.is_telescopic,
        )
        for r in tariff_rows
    ]

    return UtilityTariffConfig(
        utility=utility,
        fixed_charge_per_kw=fc.fixed_charge_per_kw,
        slabs=slabs,
        fppca_charge_per_kwh=surcharge.fppca_charge_per_kwh,
        pg_surcharge_per_kwh=surcharge.pension_gratuity_surcharge_per_kwh,
        duty_fraction=surcharge.duty_fraction,
        duty_on_energy=surcharge.duty_on_energy,
        duty_on_fixed=surcharge.duty_on_fixed,
        duty_on_fppca=surcharge.duty_on_fppca,
        duty_on_pg=surcharge.duty_on_pg,
    )


def execute_and_store_calculation(
    db: Session, req: schemas.CalculateRequest, ref_date: Optional[date] = None
) -> models.CalculationRecord:
    ref_date = ref_date or date.today()
    district = resolve_district(db, req.district_id, req.pincode)
    if not district:
        raise ValueError("Invalid district_id or Karnataka pincode.")

    tariff_cfg = build_tariff_config(db, district.discom, ref_date)
    params = load_engine_params(db)

    share_row = (
        db.query(models.MonthlyGenerationShare)
        .filter(models.MonthlyGenerationShare.climate_zone == district.climate_zone)
        .first()
    )
    if not share_row:
        raise ValueError(f"Missing monthly seasonality for climate zone {district.climate_zone}")

    monthly_shares = [
        share_row.jan_share_fraction,
        share_row.feb_share_fraction,
        share_row.mar_share_fraction,
        share_row.apr_share_fraction,
        share_row.may_share_fraction,
        share_row.jun_share_fraction,
        share_row.jul_share_fraction,
        share_row.aug_share_fraction,
        share_row.sep_share_fraction,
        share_row.oct_share_fraction,
        share_row.nov_share_fraction,
        share_row.dec_share_fraction,
    ]

    tier_rows = db.query(models.CostTier).all()
    cost_tiers = [
        CostTierConfig(
            tier_name=t.tier_name,
            min_kwp_inclusive=t.min_kwp_inclusive,
            max_kwp_exclusive=t.max_kwp_exclusive,
            base_fixed_cost=t.base_fixed_cost,
            variable_cost_per_kwp=t.variable_cost_per_kwp,
        )
        for t in tier_rows
    ]

    sub_rows = db.query(models.SubsidyRule).all()
    subsidy_slabs = [
        SubsidySlabConfig(
            slab_name=s.slab_name,
            min_kwp_inclusive=s.min_kwp_inclusive,
            max_kwp_exclusive=s.max_kwp_exclusive,
            subsidy_rate_per_kw=s.subsidy_rate_per_kw,
            slab_max_cap=s.slab_max_cap,
        )
        for s in sub_rows
    ]

    exp_rows = db.query(models.SolarExportTariff).all()
    export_rates = {
        "domestic_non_subsidy": 3.89,
        "pmsg_1_to_2_kw": 1.96,
        "pmsg_2_to_3_kw": 2.14,
        "pmsg_above_3_kw": 2.58,
    }
    for er in exp_rows:
        cat = (er.category or "").lower()
        band = (er.capacity_band_or_scheme or "").lower()
        if "non-subsidy" in cat:
            export_rates["domestic_non_subsidy"] = er.tariff_per_kwh
        elif "surya ghar" in cat:
            if "1-2" in band:
                export_rates["pmsg_1_to_2_kw"] = er.tariff_per_kwh
            elif "2 kw up to 3" in band:
                export_rates["pmsg_2_to_3_kw"] = er.tariff_per_kwh
            elif "above 3" in band:
                export_rates["pmsg_above_3_kw"] = er.tariff_per_kwh

    gj_cfg = GruhaJyothiConfig(
        enabled=req.gruha_jyothi_enabled,
        fy2223_avg_units=req.fy2223_avg_units,
    )

    calc_output = calculate_rooftop_solar_roi(
        district_id=district.district_id,
        district_name=district.district_name,
        discom=district.discom,
        climate_zone=district.climate_zone,
        annual_yield_kwh_kwp=district.annual_yield_kwh_kwp,
        monthly_shares=monthly_shares,
        tariff=tariff_cfg,
        cost_tiers=cost_tiers,
        subsidy_slabs=subsidy_slabs,
        export_rates=export_rates,
        params=params,
        monthly_bill_inr=req.monthly_bill_inr,
        monthly_units_kwh=req.monthly_units_kwh,
        roof_area_sqm=req.roof_area_sqm,
        sanctioned_load_kw=req.sanctioned_load_kw,
        apply_subsidy=req.apply_subsidy,
        gj=gj_cfg,
    )

    sources_snapshot = [
        {
            "label": f"Solar Yield ({district.district_name})",
            "value": f"{district.annual_yield_kwh_kwp} kWh/kWp/yr ({district.pvgis_database})",
            "status": district.pvgis_status,
            "last_verified": str(district.last_verified) if district.last_verified else None,
            "source_url": district.source_url,
        },
        {
            "label": f"Retail Tariff ({district.discom} LT-1)",
            "value": f"₹{tariff_cfg.slabs[0].energy_charge_per_kwh:.2f}/kWh + ₹{tariff_cfg.fixed_charge_per_kw:.0f}/kW fixed",
            "status": "CONFIRMED_BY_KERC",
            "last_verified": "2026-10-13",
            "source_url": "https://kerc.karnataka.gov.in",
        },
        {
            "label": "Grid Export Rate (KERC DSPV 2026)",
            "value": f"₹{calc_output['export_rate_per_kwh']:.2f}/kWh (Monthly settlement)",
            "status": "CONFIRMED_BY_KERC",
            "last_verified": "2026-11-29",
            "source_url": "https://srtpv.bescom.org",
        },
        {
            "label": "PM Surya Ghar Subsidy",
            "value": "₹30,000/kW (first 2 kW) + ₹18,000 (3rd kW), max ₹78,000",
            "status": "RATES_CONSISTENT",
            "last_verified": None,
            "source_url": "https://pmsuryaghar.gov.in",
        },
    ]
    calc_output["sources_snapshot"] = sources_snapshot

    record = models.CalculationRecord(
        district_id=district.district_id,
        input_payload=req.model_dump(),
        result_payload=calc_output,
        recommended_kwp=calc_output["recommended_kwp"],
        annual_kwh_year1=calc_output["year1_kwh_generated"],
        annual_co2_kg_year1=calc_output["year1_co2_avoided_kg"],
    )
    db.add(record)

    impact = db.query(models.ImpactTotal).filter(models.ImpactTotal.id == 1).first()
    if not impact:
        impact = models.ImpactTotal(
            id=1,
            total_calculations=0,
            cumulative_kwp=0.0,
            cumulative_annual_kwh=0.0,
            cumulative_annual_co2_kg=0.0,
        )
        db.add(impact)

    impact.total_calculations += 1
    impact.cumulative_kwp = round(impact.cumulative_kwp + calc_output["recommended_kwp"], 2)
    impact.cumulative_annual_kwh = round(impact.cumulative_annual_kwh + calc_output["year1_kwh_generated"], 1)
    impact.cumulative_annual_co2_kg = round(impact.cumulative_annual_co2_kg + calc_output["year1_co2_avoided_kg"], 1)
    impact.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(record)
    return record
