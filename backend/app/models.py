import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, Date, DateTime, Text, JSON, ForeignKey
)
from .database import Base


class District(Base):
    __tablename__ = "districts"

    district_id = Column(String(64), primary_key=True, index=True)
    district_name = Column(String(128), nullable=False)
    spelling_aliases = Column(Text, nullable=True)
    discom = Column(String(32), nullable=False, index=True)
    climate_zone = Column(String(64), nullable=False, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    annual_yield_kwh_kwp = Column(Integer, nullable=False)
    pvgis_database = Column(String(64), nullable=False)
    pvgis_tilt_deg = Column(Integer, nullable=False)
    pvgis_azimuth_deg = Column(Integer, nullable=False)
    pvgis_system_losses_fraction = Column(Float, nullable=False)
    valid_from = Column(Date, nullable=False)
    valid_to = Column(Date, nullable=True)
    source_url = Column(Text, nullable=True)
    last_verified = Column(Date, nullable=True)
    pvgis_status = Column(String(64), nullable=True)
    escom_mapping_status = Column(String(64), nullable=True)


class Pincode(Base):
    __tablename__ = "pincodes"

    pincode = Column(String(6), primary_key=True, index=True)
    district_id = Column(String(64), ForeignKey("districts.district_id"), nullable=False, index=True)


class DiscomEnergyTariff(Base):
    __tablename__ = "tariffs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    utility = Column(String(32), nullable=False, index=True)
    tariff_category = Column(String(64), nullable=False)
    lower_bound_units = Column(Integer, nullable=False)
    upper_bound_units = Column(Integer, nullable=False)
    is_telescopic = Column(Boolean, nullable=False, default=False)
    energy_charge_per_kwh = Column(Float, nullable=False)
    valid_from = Column(Date, nullable=False)
    valid_to = Column(Date, nullable=True)
    source_document = Column(Text, nullable=True)
    source_url = Column(Text, nullable=True)
    verification_status = Column(String(64), nullable=True)
    last_verified = Column(Date, nullable=True)


class DiscomFixedCharge(Base):
    __tablename__ = "fixed_charges"

    id = Column(Integer, primary_key=True, autoincrement=True)
    utility = Column(String(32), nullable=False, index=True)
    tariff_category = Column(String(64), nullable=False)
    sanctioned_load_basis = Column(String(128), nullable=True)
    fixed_charge_per_kw = Column(Float, nullable=False)
    valid_from = Column(Date, nullable=False)
    valid_to = Column(Date, nullable=True)
    source_document = Column(Text, nullable=True)
    source_url = Column(Text, nullable=True)
    verification_status = Column(String(64), nullable=True)
    last_verified = Column(Date, nullable=True)


class FppcaSurcharge(Base):
    __tablename__ = "surcharges"

    id = Column(Integer, primary_key=True, autoincrement=True)
    utility = Column(String(32), nullable=False, index=True)
    tariff_category = Column(String(64), nullable=False)
    fppca_charge_per_kwh = Column(Float, nullable=False)
    pension_gratuity_surcharge_per_kwh = Column(Float, nullable=False)
    duty_fraction = Column(Float, nullable=False)
    duty_on_energy = Column(Boolean, nullable=False, default=True)
    duty_on_fixed = Column(Boolean, nullable=False, default=False)
    duty_on_fppca = Column(Boolean, nullable=False, default=False)
    duty_on_pg = Column(Boolean, nullable=False, default=False)
    valid_from = Column(Date, nullable=False)
    valid_to = Column(Date, nullable=True)
    source_document = Column(Text, nullable=True)
    source_url = Column(Text, nullable=True)
    verification_status = Column(String(64), nullable=True)
    last_verified = Column(Date, nullable=True)


class MonthlyGenerationShare(Base):
    __tablename__ = "monthly_generation_shares"

    id = Column(Integer, primary_key=True, autoincrement=True)
    climate_zone = Column(String(64), nullable=False, index=True)
    tariff_category = Column(String(64), nullable=True)
    jan_share_fraction = Column(Float, nullable=False)
    feb_share_fraction = Column(Float, nullable=False)
    mar_share_fraction = Column(Float, nullable=False)
    apr_share_fraction = Column(Float, nullable=False)
    may_share_fraction = Column(Float, nullable=False)
    jun_share_fraction = Column(Float, nullable=False)
    jul_share_fraction = Column(Float, nullable=False)
    aug_share_fraction = Column(Float, nullable=False)
    sep_share_fraction = Column(Float, nullable=False)
    oct_share_fraction = Column(Float, nullable=False)
    nov_share_fraction = Column(Float, nullable=False)
    dec_share_fraction = Column(Float, nullable=False)
    valid_from = Column(Date, nullable=False)
    valid_to = Column(Date, nullable=True)
    source_document = Column(Text, nullable=True)
    source_url = Column(Text, nullable=True)
    verification_status = Column(String(64), nullable=True)
    last_verified = Column(Date, nullable=True)


class SolarExportTariff(Base):
    __tablename__ = "export_rates"

    id = Column(Integer, primary_key=True, autoincrement=True)
    category = Column(String(64), nullable=False)
    capacity_band_or_scheme = Column(String(128), nullable=False)
    tariff_per_kwh = Column(Float, nullable=False)
    settlement_rule = Column(Text, nullable=True)
    status = Column(String(64), nullable=True)
    evidence_or_reason = Column(Text, nullable=True)
    source_url = Column(Text, nullable=True)
    checked_on = Column(Date, nullable=True)


class GruhaJyothiRule(Base):
    __tablename__ = "gruha_jyothi_rules"

    id = Column(Integer, primary_key=True, autoincrement=True)
    scheme_name = Column(String(64), nullable=False)
    eligible_category = Column(String(64), nullable=True)
    baseline_period = Column(String(128), nullable=True)
    max_entitlement_cap_units = Column(Integer, nullable=False, default=200)
    min_entitlement_units = Column(Integer, nullable=False, default=50)
    buffer_fraction = Column(Float, nullable=False, default=0.10)
    entitlement_rounding = Column(String(64), nullable=True)
    subsidised_units_rule = Column(String(128), nullable=True)
    subsidy_covers_fixed_charge = Column(Boolean, nullable=False, default=True)
    exceed_rule = Column(String(128), nullable=True)
    solar_net_metering_interaction_status = Column(String(64), nullable=True)
    solar_net_metering_working_rule = Column(String(128), nullable=True)
    apply_by_default = Column(Boolean, nullable=False, default=False)
    valid_from = Column(Date, nullable=False)
    valid_to = Column(Date, nullable=True)
    source_document = Column(Text, nullable=True)
    source_url = Column(Text, nullable=True)
    verification_status = Column(String(64), nullable=True)
    last_verified = Column(Date, nullable=True)
    notes = Column(Text, nullable=True)


class CostTier(Base):
    __tablename__ = "cost_tiers"

    id = Column(Integer, primary_key=True, autoincrement=True)
    tier_name = Column(String(128), nullable=False)
    min_kwp_inclusive = Column(Float, nullable=False)
    max_kwp_exclusive = Column(Float, nullable=False)
    base_fixed_cost = Column(Float, nullable=False)
    variable_cost_per_kwp = Column(Float, nullable=False)
    includes_gst = Column(Boolean, nullable=False, default=True)
    includes_net_meter = Column(Boolean, nullable=False, default=True)
    includes_installation = Column(Boolean, nullable=False, default=True)
    quote_date = Column(Date, nullable=True)
    source_reference = Column(Text, nullable=True)
    valid_from = Column(Date, nullable=False)
    valid_to = Column(Date, nullable=True)
    verification_status = Column(String(64), nullable=True)
    last_verified = Column(Date, nullable=True)
    quote_status = Column(String(64), nullable=True)


class SubsidyRule(Base):
    __tablename__ = "subsidy_rules"

    id = Column(Integer, primary_key=True, autoincrement=True)
    slab_name = Column(String(64), nullable=False)
    min_kwp_inclusive = Column(Float, nullable=False)
    max_kwp_exclusive = Column(Float, nullable=False)
    subsidy_rate_per_kw = Column(Float, nullable=False)
    slab_max_cap = Column(Float, nullable=False)
    valid_from = Column(Date, nullable=False)
    valid_to = Column(Date, nullable=True)
    eligibility_note = Column(Text, nullable=True)
    source_url = Column(Text, nullable=True)
    verification_status = Column(String(64), nullable=True)
    last_verified = Column(Date, nullable=True)


class EngineDefault(Base):
    __tablename__ = "assumptions"

    parameter_name = Column(String(128), primary_key=True)
    parameter_category = Column(String(64), nullable=False)
    value = Column(String(128), nullable=False)
    unit = Column(String(64), nullable=True)
    scenario_type = Column(String(32), nullable=True)
    status = Column(String(64), nullable=True)
    description_notes = Column(Text, nullable=True)


class CalculationRecord(Base):
    __tablename__ = "calculations"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    district_id = Column(String(64), ForeignKey("districts.district_id"), nullable=False)
    input_payload = Column(JSON, nullable=False)
    result_payload = Column(JSON, nullable=False)
    recommended_kwp = Column(Float, nullable=False)
    annual_kwh_year1 = Column(Float, nullable=False)
    annual_co2_kg_year1 = Column(Float, nullable=False)


class Lead(Base):
    __tablename__ = "leads"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    calculation_id = Column(String(36), ForeignKey("calculations.id"), nullable=True)
    name = Column(String(128), nullable=False)
    phone = Column(String(20), nullable=False)
    email = Column(String(128), nullable=True)
    district_id = Column(String(64), ForeignKey("districts.district_id"), nullable=False)
    recommended_kwp = Column(Float, nullable=False)
    dpdp_consent = Column(Boolean, nullable=False)
    consent_timestamp = Column(DateTime, nullable=False)
    status = Column(String(32), default="NEW", nullable=False)


class ImpactTotal(Base):
    __tablename__ = "impact_totals"

    id = Column(Integer, primary_key=True, default=1)
    total_calculations = Column(Integer, default=0, nullable=False)
    cumulative_kwp = Column(Float, default=0.0, nullable=False)
    cumulative_annual_kwh = Column(Float, default=0.0, nullable=False)
    cumulative_annual_co2_kg = Column(Float, default=0.0, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)
