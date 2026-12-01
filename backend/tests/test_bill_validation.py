from app.calc_engine import (
    UtilityTariffConfig,
    TariffSlab,
    GruhaJyothiConfig,
    calculate_monthly_bill,
    estimate_units_from_bill,
)

BESCOM_OCT_2026_TARIFF = UtilityTariffConfig(
    utility="BESCOM",
    fixed_charge_per_kw=150.0,
    slabs=[TariffSlab(lower_bound_units=0, upper_bound_units=999999, energy_charge_per_kwh=5.80, is_telescopic=False)],
    fppca_charge_per_kwh=-0.34,
    pg_surcharge_per_kwh=0.35,
    duty_fraction=0.09,
    duty_on_energy=True,
    duty_on_fixed=False,
    duty_on_fppca=False,
    duty_on_pg=False,
)


def test_real_bescom_bill_1_reproduced_to_paisa():
    gj = GruhaJyothiConfig(enabled=True, fy2223_avg_units=86.58)
    res = calculate_monthly_bill(
        units=99,
        sanctioned_load_kw=1.0,
        tariff=BESCOM_OCT_2026_TARIFF,
        gj=gj,
    )
    assert res["entitlement_units"] == 95
    assert res["subsidised_units"] == 95.0
    assert res["chargeable_units"] == 4.0
    assert res["fixed_charge"] == 150.00
    assert res["energy_charge"] == 574.20
    assert res["fppca"] == -33.66
    assert res["pg_surcharge"] == 34.65
    assert res["tax"] == 51.68
    assert res["subtotal_1"] == 776.87
    assert res["subtotal_2_subsidy"] == 751.54
    assert res["bill_amount"] == 25.33


def test_real_bescom_bill_2_reproduced_to_paisa():
    gj = GruhaJyothiConfig(enabled=True, fy2223_avg_units=40.0)
    res = calculate_monthly_bill(
        units=39,
        sanctioned_load_kw=2.0,
        tariff=BESCOM_OCT_2026_TARIFF,
        gj=gj,
    )
    assert res["entitlement_units"] == 50
    assert res["subsidised_units"] == 39.0
    assert res["chargeable_units"] == 0.0
    assert res["fixed_charge"] == 300.00
    assert res["energy_charge"] == 226.20
    assert res["subtotal_1"] == 546.95
    assert res["subtotal_2_subsidy"] == 546.95
    assert res["bill_amount"] == 0.00


def test_bill_to_units_inversion_round_trip():
    forward = calculate_monthly_bill(units=350.0, sanctioned_load_kw=3.0, tariff=BESCOM_OCT_2026_TARIFF)
    inverted_units = estimate_units_from_bill(
        monthly_bill_inr=forward["bill_amount"],
        sanctioned_load_kw=3.0,
        tariff=BESCOM_OCT_2026_TARIFF,
    )
    assert abs(inverted_units - 350.0) < 0.2
