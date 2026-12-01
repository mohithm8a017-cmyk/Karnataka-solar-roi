from app.calc_engine import (
    UtilityTariffConfig,
    TariffSlab,
    CostTierConfig,
    SubsidySlabConfig,
    EngineParams,
    calculate_capex,
    calculate_subsidy,
    select_export_tariff,
    calculate_rooftop_solar_roi,
)

COST_TIERS = [
    CostTierConfig("Small (0-3 kWp)", 0, 3, 15000, 50000),
    CostTierConfig("Medium (3-10 kWp)", 3, 10, 27000, 46000),
    CostTierConfig("Large (10-50 kWp)", 10, 50, 57000, 43000),
]

SUBSIDY_SLABS = [
    SubsidySlabConfig("First 2 kWp", 0, 2, 30000, 60000),
    SubsidySlabConfig("3rd kWp", 2, 3, 18000, 18000),
    SubsidySlabConfig("Above 3 kWp", 3, 50, 0, 0),
]

TARIFF = UtilityTariffConfig(
    utility="BESCOM",
    fixed_charge_per_kw=150.0,
    slabs=[TariffSlab(0, 999999, 5.80, False)],
    fppca_charge_per_kwh=0.34,
    pg_surcharge_per_kwh=0.35,
    duty_fraction=0.09,
)

SOUTH_SHARES = [0.1039, 0.0994, 0.1045, 0.0912, 0.0852, 0.0668, 0.0614, 0.0662, 0.0732, 0.0815, 0.0777, 0.0890]
EXPORT_RATES = {
    "domestic_non_subsidy": 3.89,
    "pmsg_1_to_2_kw": 1.96,
    "pmsg_2_to_3_kw": 2.14,
    "pmsg_above_3_kw": 2.58,
}


def test_cost_tiers_are_continuous_and_strictly_increasing():
    params = EngineParams()
    c_3_0 = calculate_capex(3.0, COST_TIERS, params)["gross_cost"]
    c_3_1 = calculate_capex(3.1, COST_TIERS, params)["gross_cost"]
    c_10_0 = calculate_capex(10.0, COST_TIERS, params)["gross_cost"]
    c_10_1 = calculate_capex(10.1, COST_TIERS, params)["gross_cost"]

    assert c_3_0 == 165000.0
    assert c_3_1 > c_3_0
    assert c_10_0 == 487000.0
    assert c_10_1 > c_10_0


def test_pm_surya_ghar_subsidy_slabs():
    assert calculate_subsidy(1.0, SUBSIDY_SLABS) == 30000.0
    assert calculate_subsidy(2.0, SUBSIDY_SLABS) == 60000.0
    assert calculate_subsidy(2.5, SUBSIDY_SLABS) == 69000.0
    assert calculate_subsidy(3.0, SUBSIDY_SLABS) == 78000.0
    assert calculate_subsidy(5.0, SUBSIDY_SLABS) == 78000.0
    assert calculate_subsidy(3.0, SUBSIDY_SLABS, apply_subsidy=False) == 0.0


def test_export_tariff_selection():
    assert select_export_tariff(2.0, True, EXPORT_RATES) == 1.96
    assert select_export_tariff(3.0, True, EXPORT_RATES) == 2.14
    assert select_export_tariff(5.0, True, EXPORT_RATES) == 2.58
    assert select_export_tariff(3.0, False, EXPORT_RATES) == 3.89


def test_full_bengaluru_roi_calculation_and_roof_cap():
    params = EngineParams()
    res = calculate_rooftop_solar_roi(
        district_id="bengaluru_urban",
        district_name="Bengaluru Urban",
        discom="BESCOM",
        climate_zone="South Interior Karnataka",
        annual_yield_kwh_kwp=1517,
        monthly_shares=SOUTH_SHARES,
        tariff=TARIFF,
        cost_tiers=COST_TIERS,
        subsidy_slabs=SUBSIDY_SLABS,
        export_rates=EXPORT_RATES,
        params=params,
        monthly_bill_inr=4500.0,
        roof_area_sqm=25.0,
        sanctioned_load_kw=4.0,
    )
    assert res["recommended_kwp"] == 2.5
    assert res["limiting_factor"] == "ROOF_AREA"
    assert res["subsidy_inr"] == 69000.0
    assert res["scenarios"]["optimistic"]["twenty_five_year_net_savings_inr"] > res["scenarios"]["expected"]["twenty_five_year_net_savings_inr"]
    assert res["scenarios"]["expected"]["twenty_five_year_net_savings_inr"] > res["scenarios"]["conservative"]["twenty_five_year_net_savings_inr"]
    assert res["scenarios"]["expected"]["payback_years"] is not None
    assert 2.0 < res["scenarios"]["expected"]["payback_years"] < 8.0
