import os
import secrets
import time
from collections import defaultdict
from datetime import datetime
from typing import List

from fastapi import FastAPI, Depends, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from sqlalchemy.orm import Session

from .database import Base, engine, get_db
from . import models, schemas, crud

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Karnataka Rooftop Solar ROI Calculator API",
    version="0.1.0",
    description="Transparent rooftop solar financial & carbon calculator for Karnataka ESCOM consumers.",
)

origins = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBasic()

_RATE_LIMIT_STORE: dict[str, list[float]] = defaultdict(list)


def check_rate_limit(request: Request, max_requests: int = 30, window_sec: int = 60):
    ip = request.client.host if request.client else "unknown"
    now = time.time()
    recent = [t for t in _RATE_LIMIT_STORE[ip] if now - t < window_sec]
    if len(recent) >= max_requests:
        raise HTTPException(status_code=429, detail="Too many requests. Please try again shortly.")
    recent.append(now)
    _RATE_LIMIT_STORE[ip] = recent


def verify_admin(credentials: HTTPBasicCredentials = Depends(security)):
    expected_user = os.getenv("ADMIN_USERNAME", "admin")
    expected_pass = os.getenv("ADMIN_PASSWORD", "change-me-strong-password")
    ok_user = secrets.compare_digest(credentials.username.encode("utf8"), expected_user.encode("utf8"))
    ok_pass = secrets.compare_digest(credentials.password.encode("utf8"), expected_pass.encode("utf8"))
    if not (ok_user and ok_pass):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin credentials",
            headers={"WWW-Authenticate": "Basic"},
        )
    return credentials.username


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/districts", response_model=List[schemas.DistrictOut])
def list_districts(db: Session = Depends(get_db)):
    return db.query(models.District).order_by(models.District.district_name.asc()).all()


@app.get("/pincodes/{pincode}", response_model=schemas.DistrictOut)
def lookup_pincode(pincode: str, db: Session = Depends(get_db)):
    district = crud.resolve_district(db, district_id=None, pincode=pincode)
    if not district:
        raise HTTPException(status_code=404, detail="Pincode not found in Karnataka dataset.")
    return district


@app.post("/calculate", response_model=schemas.CalculateResponse)
def calculate_roi(
    payload: schemas.CalculateRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    check_rate_limit(request, max_requests=30, window_sec=60)
    try:
        record = crud.execute_and_store_calculation(db, payload)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    res = record.result_payload
    return schemas.CalculateResponse(
        calculation_id=record.id,
        created_at=record.created_at,
        **res,
    )


@app.get("/results/{calculation_id}", response_model=schemas.CalculateResponse)
def get_saved_result(calculation_id: str, db: Session = Depends(get_db)):
    record = db.query(models.CalculationRecord).filter(models.CalculationRecord.id == calculation_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Calculation result not found.")
    return schemas.CalculateResponse(
        calculation_id=record.id,
        created_at=record.created_at,
        **record.result_payload,
    )


@app.get("/assumptions")
def get_assumptions(db: Session = Depends(get_db)):
    defaults = db.query(models.EngineDefault).all()
    tariffs = db.query(models.DiscomEnergyTariff).all()
    fixed = db.query(models.DiscomFixedCharge).all()
    surcharges = db.query(models.FppcaSurcharge).all()
    export_rates = db.query(models.SolarExportTariff).all()
    subsidies = db.query(models.SubsidyRule).all()
    costs = db.query(models.CostTier).all()
    return {
        "defaults": [
            {
                "category": d.parameter_category,
                "name": d.parameter_name,
                "value": d.value,
                "unit": d.unit,
                "scenario": d.scenario_type,
                "status": d.status,
                "notes": d.description_notes,
            }
            for d in defaults
        ],
        "tariffs": [
            {
                "utility": t.utility,
                "category": t.tariff_category,
                "rate_inr_kwh": t.energy_charge_per_kwh,
                "valid_from": str(t.valid_from),
                "valid_to": str(t.valid_to) if t.valid_to else None,
                "status": t.verification_status,
                "last_verified": str(t.last_verified) if t.last_verified else None,
                "source_url": t.source_url,
            }
            for t in tariffs
        ],
        "fixed_charges": [
            {
                "utility": f.utility,
                "rate_inr_kw": f.fixed_charge_per_kw,
                "status": f.verification_status,
                "last_verified": str(f.last_verified) if f.last_verified else None,
            }
            for f in fixed
        ],
        "surcharges": [
            {
                "utility": s.utility,
                "fppca": s.fppca_charge_per_kwh,
                "pg_surcharge": s.pension_gratuity_surcharge_per_kwh,
                "duty_fraction": s.duty_fraction,
                "status": s.verification_status,
                "last_verified": str(s.last_verified) if s.last_verified else None,
            }
            for s in surcharges
        ],
        "export_rates": [
            {
                "category": e.category,
                "band": e.capacity_band_or_scheme,
                "rate_inr_kwh": e.tariff_per_kwh,
                "settlement": e.settlement_rule,
                "status": e.status,
                "checked_on": str(e.checked_on) if e.checked_on else None,
            }
            for e in export_rates
        ],
        "subsidies": [
            {
                "slab": s.slab_name,
                "rate_inr_kw": s.subsidy_rate_per_kw,
                "max_cap": s.slab_max_cap,
                "status": s.verification_status,
            }
            for s in subsidies
        ],
        "cost_tiers": [
            {
                "tier": c.tier_name,
                "min_kwp": c.min_kwp_inclusive,
                "max_kwp": c.max_kwp_exclusive,
                "base_inr": c.base_fixed_cost,
                "per_kwp_inr": c.variable_cost_per_kwp,
                "status": c.verification_status,
            }
            for c in costs
        ],
    }


@app.get("/impact", response_model=schemas.ImpactOut)
def get_impact(db: Session = Depends(get_db)):
    impact = db.query(models.ImpactTotal).filter(models.ImpactTotal.id == 1).first()
    if not impact:
        return schemas.ImpactOut(
            total_calculations=0,
            cumulative_kwp=0.0,
            cumulative_annual_kwh=0.0,
            cumulative_annual_co2_kg=0.0,
            updated_at=datetime.utcnow(),
        )
    return impact


@app.post("/leads", response_model=schemas.LeadOut, status_code=201)
def create_lead(
    payload: schemas.LeadCreate,
    request: Request,
    db: Session = Depends(get_db),
):
    check_rate_limit(request, max_requests=10, window_sec=60)
    district = crud.resolve_district(db, payload.district_id, None)
    if not district:
        raise HTTPException(status_code=400, detail="Invalid district_id.")

    lead = models.Lead(
        calculation_id=payload.calculation_id,
        name=payload.name.strip(),
        phone=payload.phone.strip(),
        email=payload.email.strip() if payload.email else None,
        district_id=district.district_id,
        recommended_kwp=payload.recommended_kwp,
        dpdp_consent=payload.dpdp_consent,
        consent_timestamp=datetime.utcnow(),
        status="NEW",
    )
    db.add(lead)
    db.commit()
    db.refresh(lead)
    return lead


@app.get("/admin/leads", response_model=List[schemas.LeadOut])
def admin_list_leads(
    _: str = Depends(verify_admin),
    db: Session = Depends(get_db),
):
    return db.query(models.Lead).order_by(models.Lead.created_at.desc()).all()
