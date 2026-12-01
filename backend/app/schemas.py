from datetime import datetime, date
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, field_validator


class DistrictOut(BaseModel):
    district_id: str
    district_name: str
    spelling_aliases: Optional[str] = None
    discom: str
    climate_zone: str
    annual_yield_kwh_kwp: int
    pvgis_database: str
    pvgis_tilt_deg: int
    pvgis_status: Optional[str] = None
    last_verified: Optional[date] = None

    class Config:
        from_attributes = True


class CalculateRequest(BaseModel):
    district_id: Optional[str] = Field(None, description="District slug, e.g. bengaluru_urban")
    pincode: Optional[str] = Field(None, pattern=r"^5[6-9]\d{4}$", description="6-digit Karnataka pincode")
    monthly_bill_inr: Optional[float] = Field(None, ge=0, le=500000)
    monthly_units_kwh: Optional[float] = Field(None, ge=0, le=50000)
    roof_area_sqm: float = Field(..., gt=0, le=10000)
    sanctioned_load_kw: Optional[float] = Field(None, gt=0, le=1000)
    apply_subsidy: bool = True
    gruha_jyothi_enabled: bool = False
    fy2223_avg_units: float = Field(0.0, ge=0, le=1000)


class YearlyCashFlow(BaseModel):
    year: int
    generation_kwh: float
    gross_savings_inr: float
    om_and_inverter_inr: float
    net_cash_flow_inr: float
    cumulative_cash_flow_inr: float


class ScenarioResult(BaseModel):
    escalation_rate: float
    first_year_savings_inr: float
    payback_years: Optional[float]
    npv_inr: float
    irr_fraction: Optional[float]
    twenty_five_year_net_savings_inr: float
    twenty_five_year_kwh: float
    twenty_five_year_co2_kg: float
    yearly_cash_flows: List[YearlyCashFlow]


class CalculateResponse(BaseModel):
    calculation_id: str
    created_at: datetime
    district_id: str
    district_name: str
    discom: str
    climate_zone: str
    estimated_monthly_units_kwh: float
    estimated_monthly_bill_inr: float
    sanctioned_load_kw: float
    recommended_kwp: float
    uncapped_kwp: float
    roof_cap_kwp: float
    limiting_factor: str
    gross_cost_inr: float
    cost_range_low_inr: float
    cost_range_high_inr: float
    subsidy_inr: float
    net_cost_inr: float
    export_rate_per_kwh: float
    annual_yield_kwh_kwp: float
    year1_kwh_generated: float
    year1_co2_avoided_kg: float
    scenarios: Dict[str, ScenarioResult]
    warnings: List[str]
    disclaimer: str
    sources_snapshot: List[Dict[str, Any]]


class LeadCreate(BaseModel):
    calculation_id: Optional[str] = None
    name: str = Field(..., min_length=2, max_length=128)
    phone: str = Field(..., pattern=r"^(\+91[\-\s]?)?[6-9]\d{9}$")
    email: Optional[str] = Field(None, max_length=128)
    district_id: str
    recommended_kwp: float = Field(..., gt=0, le=1000)
    dpdp_consent: bool

    @field_validator("dpdp_consent")
    @classmethod
    def consent_must_be_true(cls, v: bool) -> bool:
        if not v:
            raise ValueError("Explicit DPDP consent is required to request installer quotes.")
        return v


class LeadOut(BaseModel):
    id: str
    created_at: datetime
    calculation_id: Optional[str]
    name: str
    phone: str
    email: Optional[str]
    district_id: str
    recommended_kwp: float
    dpdp_consent: bool
    consent_timestamp: datetime
    status: str

    class Config:
        from_attributes = True


class ImpactOut(BaseModel):
    total_calculations: int
    cumulative_kwp: float
    cumulative_annual_kwh: float
    cumulative_annual_co2_kg: float
    updated_at: datetime
