from datetime import date
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.database import Base, get_db
from app import models

SQLALCHEMY_DATABASE_URL = "sqlite:///./test_api.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


def setup_module():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    db.add(
        models.District(
            district_id="bengaluru_urban",
            district_name="Bengaluru Urban",
            discom="BESCOM",
            climate_zone="South Interior Karnataka",
            latitude=12.9716,
            longitude=77.5946,
            annual_yield_kwh_kwp=1517,
            pvgis_database="PVGIS-ERA5",
            pvgis_tilt_deg=16,
            pvgis_azimuth_deg=0,
            pvgis_system_losses_fraction=0.14,
            valid_from=date(2026, 4, 1),
            pvgis_status="VERIFIED_PVGIS",
        )
    )
    db.add(
        models.DiscomFixedCharge(
            utility="BESCOM",
            tariff_category="LT-1 Domestic",
            fixed_charge_per_kw=150.0,
            valid_from=date(2026, 4, 1),
        )
    )
    db.add(
        models.DiscomEnergyTariff(
            utility="BESCOM",
            tariff_category="LT-1 Domestic",
            lower_bound_units=0,
            upper_bound_units=999999,
            is_telescopic=False,
            energy_charge_per_kwh=5.80,
            valid_from=date(2026, 4, 1),
        )
    )
    db.add(
        models.FppcaSurcharge(
            utility="BESCOM",
            tariff_category="LT-1 Domestic",
            fppca_charge_per_kwh=0.34,
            pension_gratuity_surcharge_per_kwh=0.35,
            duty_fraction=0.09,
            duty_on_energy=True,
            valid_from=date(2026, 4, 1),
        )
    )
    db.add(
        models.MonthlyGenerationShare(
            climate_zone="South Interior Karnataka",
            jan_share_fraction=0.1039,
            feb_share_fraction=0.0994,
            mar_share_fraction=0.1045,
            apr_share_fraction=0.0912,
            may_share_fraction=0.0852,
            jun_share_fraction=0.0668,
            jul_share_fraction=0.0614,
            aug_share_fraction=0.0662,
            sep_share_fraction=0.0732,
            oct_share_fraction=0.0815,
            nov_share_fraction=0.0777,
            dec_share_fraction=0.0890,
            valid_from=date(2026, 4, 1),
        )
    )
    db.add(
        models.CostTier(
            tier_name="Small",
            min_kwp_inclusive=0,
            max_kwp_exclusive=50,
            base_fixed_cost=15000,
            variable_cost_per_kwp=50000,
            valid_from=date(2026, 4, 1),
        )
    )
    db.add(
        models.SubsidyRule(
            slab_name="First 2 kWp",
            min_kwp_inclusive=0,
            max_kwp_exclusive=2,
            subsidy_rate_per_kw=30000,
            slab_max_cap=60000,
            valid_from=date(2024, 2, 13),
        )
    )
    db.add(
        models.SubsidyRule(
            slab_name="3rd kWp",
            min_kwp_inclusive=2,
            max_kwp_exclusive=3,
            subsidy_rate_per_kw=18000,
            slab_max_cap=18000,
            valid_from=date(2024, 2, 13),
        )
    )
    db.commit()
    db.close()


def test_calculate_and_lead_capture_flow():
    calc_resp = client.post(
        "/calculate",
        json={
            "district_id": "bengaluru_urban",
            "monthly_bill_inr": 3000,
            "roof_area_sqm": 40,
            "sanctioned_load_kw": 3,
        },
    )
    assert calc_resp.status_code == 200
    data = calc_resp.json()
    assert data["recommended_kwp"] == 3.0
    assert data["subsidy_inr"] == 78000.0

    bad_lead = client.post(
        "/leads",
        json={
            "calculation_id": data["calculation_id"],
            "name": "Ravi Kumar",
            "phone": "9876543210",
            "district_id": "bengaluru_urban",
            "recommended_kwp": 3.0,
            "dpdp_consent": False,
        },
    )
    assert bad_lead.status_code == 422

    good_lead = client.post(
        "/leads",
        json={
            "calculation_id": data["calculation_id"],
            "name": "Ravi Kumar",
            "phone": "9876543210",
            "district_id": "bengaluru_urban",
            "recommended_kwp": 3.0,
            "dpdp_consent": True,
        },
    )
    assert good_lead.status_code == 201

    unauth = client.get("/admin/leads")
    assert unauth.status_code == 401

    authed = client.get("/admin/leads", auth=("admin", "change-me-strong-password"))
    assert authed.status_code == 200
    assert len(authed.json()) == 1
