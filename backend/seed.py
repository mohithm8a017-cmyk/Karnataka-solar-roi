import csv
from datetime import date, datetime
import os
from app import models
from app.database import Base, SessionLocal, engine
from dotenv import load_dotenv
import openpyxl

load_dotenv()

DATA_DIR = os.getenv("DATA_DIR", "../data")
EXCEL_PATH = os.path.join(DATA_DIR, "Karnataka_Solar_MVP_Dataset_V8_PVGIS.xlsx")
PINCODE_CSV_PATH = os.path.join(DATA_DIR, "karnataka_pincodes.csv")


def _read_sheet_dicts(wb, sheet_name: str) -> list[dict]:
  ws = wb[sheet_name]
  rows = list(ws.iter_rows(values_only=True))
  if not rows:
    return []
  headers = [str(h).strip() if h is not None else "" for h in rows[0]]
  result = []
  for row in rows[1:]:
    if all(v is None for v in row):
      continue
    result.append(dict(zip(headers, row)))
  return result


def _to_date(val):
  if val is None or str(val).strip() == "":
    return None
  if isinstance(val, datetime):
    return val.date()
  if isinstance(val, date):
    return val
  return date.fromisoformat(str(val).strip()[:10])


def _to_bool(val, default=False):
  if val is None or str(val).strip() == "":
    return default
  if isinstance(val, bool):
    return val
  return str(val).strip().upper() in ("TRUE", "1", "YES")


def _to_str(val):
  if val is None:
    return None
  s = str(val).strip()
  return s if s != "" else None


def run_seed():
  if not os.path.exists(EXCEL_PATH):
    raise FileNotFoundError(f"Excel dataset not found at {EXCEL_PATH}")

  Base.metadata.create_all(bind=engine)
  db = SessionLocal()
  wb = openpyxl.load_workbook(EXCEL_PATH, data_only=True)

  try:
    # 1. Districts & Solar Yield
    dist_rows = _read_sheet_dicts(wb, "Districts & Solar Yield")
    for r in dist_rows:
      db.merge(
          models.District(
              district_id=_to_str(r["district_id"]),
              district_name=_to_str(r["district_name"]),
              spelling_aliases=_to_str(r.get("spelling_aliases")),
              discom=_to_str(r["discom"]),
              climate_zone=_to_str(r["climate_zone"]),
              latitude=float(r["latitude"]),
              longitude=float(r["longitude"]),
              annual_yield_kwh_kwp=int(r["annual_yield_kwh_kwp"]),
              pvgis_database=_to_str(r["pvgis_database"]),
              pvgis_tilt_deg=int(r["pvgis_tilt_deg"]),
              pvgis_azimuth_deg=int(r["pvgis_azimuth_deg"]),
              pvgis_system_losses_fraction=float(
                  r["pvgis_system_losses_fraction"]
              ),
              valid_from=_to_date(r["valid_from"]) or date(2026, 4, 1),
              valid_to=_to_date(r.get("valid_to")),
              source_url=_to_str(r.get("source_url")),
              last_verified=_to_date(r.get("last_verified")),
              pvgis_status=_to_str(r.get("pvgis_status")),
              escom_mapping_status=_to_str(r.get("escom_mapping_status")),
          )
      )
    db.commit()
    print(f"Seeded {len(dist_rows)} districts.")

    # 2. Pincodes CSV
    if os.path.exists(PINCODE_CSV_PATH):
      pin_count = 0
      with open(PINCODE_CSV_PATH, mode="r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for r in reader:
          pin = _to_str(r.get("pincode"))
          did = _to_str(r.get("district_id"))
          if pin and did:
            db.merge(models.Pincode(pincode=pin, district_id=did))
            pin_count += 1
      db.commit()
      print(f"Seeded {pin_count} pincodes.")
    else:
      print(f"Note: {PINCODE_CSV_PATH} not found; skipping pincode table.")

    # 3. DISCOM Fixed Charges
    db.query(models.DiscomFixedCharge).delete()
    for r in _read_sheet_dicts(wb, "DISCOM Fixed Charges"):
      db.add(
          models.DiscomFixedCharge(
              utility=_to_str(r["utility"]),
              tariff_category=_to_str(r["tariff_category"]),
              sanctioned_load_basis=_to_str(r.get("sanctioned_load_basis")),
              fixed_charge_per_kw=float(r["fixed_charge_per_kw"]),
              valid_from=_to_date(r["valid_from"]) or date(2026, 4, 1),
              valid_to=_to_date(r.get("valid_to")),
              source_document=_to_str(r.get("source_document")),
              source_url=_to_str(r.get("source_url")),
              verification_status=_to_str(r.get("verification_status")),
              last_verified=_to_date(r.get("last_verified")),
          )
      )

    # 4. DISCOM Energy Tariffs
    db.query(models.DiscomEnergyTariff).delete()
    for r in _read_sheet_dicts(wb, "DISCOM Energy Tariffs"):
      db.add(
          models.DiscomEnergyTariff(
              utility=_to_str(r["utility"]),
              tariff_category=_to_str(r["tariff_category"]),
              lower_bound_units=int(r["lower_bound_units"]),
              upper_bound_units=int(r["upper_bound_units"]),
              is_telescopic=_to_bool(r.get("is_telescopic"), default=False),
              energy_charge_per_kwh=float(r["energy_charge_per_kwh"]),
              valid_from=_to_date(r["valid_from"]) or date(2026, 4, 1),
              valid_to=_to_date(r.get("valid_to")),
              source_document=_to_str(r.get("source_document")),
              source_url=_to_str(r.get("source_url")),
              verification_status=_to_str(r.get("verification_status")),
              last_verified=_to_date(r.get("last_verified")),
          )
      )

    # 5. FPPCA & Surcharges
    db.query(models.FppcaSurcharge).delete()
    for r in _read_sheet_dicts(wb, "FPPCA & Surcharges"):
      db.add(
          models.FppcaSurcharge(
              utility=_to_str(r["utility"]),
              tariff_category=_to_str(r["tariff_category"]),
              fppca_charge_per_kwh=float(r["fppca_charge_per_kwh"]),
              pension_gratuity_surcharge_per_kwh=float(
                  r["pension_gratuity_surcharge_per_kwh"]
              ),
              duty_fraction=float(r["duty_fraction"]),
              duty_on_energy=_to_bool(r.get("duty_on_energy"), default=True),
              duty_on_fixed=_to_bool(r.get("duty_on_fixed"), default=False),
              duty_on_fppca=_to_bool(r.get("duty_on_fppca"), default=False),
              duty_on_pg=_to_bool(r.get("duty_on_pg"), default=False),
              valid_from=_to_date(r["valid_from"]) or date(2026, 4, 1),
              valid_to=_to_date(r.get("valid_to")),
              source_document=_to_str(r.get("source_document")),
              source_url=_to_str(r.get("source_url")),
              verification_status=_to_str(r.get("verification_status")),
              last_verified=_to_date(r.get("last_verified")),
          )
      )

    # 6. Monthly Generation Shares
    db.query(models.MonthlyGenerationShare).delete()
    for r in _read_sheet_dicts(wb, "Net Metering & Export Rates"):
      db.add(
          models.MonthlyGenerationShare(
              climate_zone=_to_str(r["climate_zone"]),
              tariff_category=_to_str(r.get("tariff_category")),
              jan_share_fraction=float(r["jan_share_fraction"]),
              feb_share_fraction=float(r["feb_share_fraction"]),
              mar_share_fraction=float(r["mar_share_fraction"]),
              apr_share_fraction=float(r["apr_share_fraction"]),
              may_share_fraction=float(r["may_share_fraction"]),
              jun_share_fraction=float(r["jun_share_fraction"]),
              jul_share_fraction=float(r["jul_share_fraction"]),
              aug_share_fraction=float(r["aug_share_fraction"]),
              sep_share_fraction=float(r["sep_share_fraction"]),
              oct_share_fraction=float(r["oct_share_fraction"]),
              nov_share_fraction=float(r["nov_share_fraction"]),
              dec_share_fraction=float(r["dec_share_fraction"]),
              valid_from=_to_date(r["valid_from"]) or date(2026, 4, 1),
              valid_to=_to_date(r.get("valid_to")),
              source_document=_to_str(r.get("source_document")),
              source_url=_to_str(r.get("source_url")),
              verification_status=_to_str(r.get("verification_status")),
              last_verified=_to_date(r.get("last_verified")),
          )
      )

    # 7. Solar Export Tariffs
    db.query(models.SolarExportTariff).delete()
    for r in _read_sheet_dicts(wb, "Solar Export Tariffs"):
      db.add(
          models.SolarExportTariff(
              category=_to_str(r["category"]),
              capacity_band_or_scheme=_to_str(r["capacity_band_or_scheme"]),
              tariff_per_kwh=float(r["tariff_per_kwh"]),
              settlement_rule=_to_str(r.get("settlement_rule")),
              status=_to_str(r.get("status")),
              evidence_or_reason=_to_str(r.get("evidence_or_reason")),
              source_url=_to_str(r.get("source_url")),
              checked_on=_to_date(r.get("checked_on")),
          )
      )

    # 8. Gruha Jyothi Scheme
    db.query(models.GruhaJyothiRule).delete()
    for r in _read_sheet_dicts(wb, "Gruha Jyothi Scheme"):
      db.add(
          models.GruhaJyothiRule(
              scheme_name=_to_str(r["scheme_name"]),
              eligible_category=_to_str(r.get("eligible_category")),
              baseline_period=_to_str(r.get("baseline_period")),
              max_entitlement_cap_units=int(r["max_entitlement_cap_units"]),
              min_entitlement_units=int(r["min_entitlement_units"]),
              buffer_fraction=float(r["buffer_fraction"]),
              entitlement_rounding=_to_str(r.get("entitlement_rounding")),
              subsidised_units_rule=_to_str(r.get("subsidised_units_rule")),
              subsidy_covers_fixed_charge=_to_bool(
                  r.get("subsidy_covers_fixed_charge"), default=True
              ),
              exceed_rule=_to_str(r.get("exceed_rule")),
              solar_net_metering_interaction_status=_to_str(
                  r.get("solar_net_metering_interaction_status")
              ),
              solar_net_metering_working_rule=_to_str(
                  r.get("solar_net_metering_working_rule")
              ),
              apply_by_default=_to_bool(
                  r.get("apply_by_default"), default=False
              ),
              valid_from=_to_date(r["valid_from"]) or date(2023, 8, 1),
              valid_to=_to_date(r.get("valid_to")),
              source_document=_to_str(r.get("source_document")),
              source_url=_to_str(r.get("source_url")),
              verification_status=_to_str(r.get("verification_status")),
              last_verified=_to_date(r.get("last_verified")),
              notes=_to_str(r.get("notes")),
          )
      )

    # 9. Costs & Benchmark Tiers
    db.query(models.CostTier).delete()
    for r in _read_sheet_dicts(wb, "Costs & Benchmark Tiers"):
      db.add(
          models.CostTier(
              tier_name=_to_str(r["tier_name"]),
              min_kwp_inclusive=float(r["min_kwp_inclusive"]),
              max_kwp_exclusive=float(r["max_kwp_exclusive"]),
              base_fixed_cost=float(r["base_fixed_cost"]),
              variable_cost_per_kwp=float(r["variable_cost_per_kwp"]),
              includes_gst=_to_bool(r.get("includes_gst"), default=True),
              includes_net_meter=_to_bool(
                  r.get("includes_net_meter"), default=True
              ),
              includes_installation=_to_bool(
                  r.get("includes_installation"), default=True
              ),
              quote_date=_to_date(r.get("quote_date")),
              source_reference=_to_str(r.get("source_reference")),
              valid_from=_to_date(r["valid_from"]) or date(2026, 4, 1),
              valid_to=_to_date(r.get("valid_to")),
              verification_status=_to_str(r.get("verification_status")),
              last_verified=_to_date(r.get("last_verified")),
              quote_status=_to_str(r.get("quote_status")),
          )
      )

    # 10. PM Surya Ghar Subsidy
    db.query(models.SubsidyRule).delete()
    for r in _read_sheet_dicts(wb, "PM Surya Ghar Subsidy"):
      db.add(
          models.SubsidyRule(
              slab_name=_to_str(r["slab_name"]),
              min_kwp_inclusive=float(r["min_kwp_inclusive"]),
              max_kwp_exclusive=float(r["max_kwp_exclusive"]),
              subsidy_rate_per_kw=float(r["subsidy_rate_per_kw"]),
              slab_max_cap=float(r["slab_max_cap"]),
              valid_from=_to_date(r["valid_from"]) or date(2024, 2, 13),
              valid_to=_to_date(r.get("valid_to")),
              eligibility_note=_to_str(r.get("eligibility_note")),
              source_url=_to_str(r.get("source_url")),
              verification_status=_to_str(r.get("verification_status")),
              last_verified=_to_date(r.get("last_verified")),
          )
      )

    # 11. Engine Defaults & Scenarios
    for r in _read_sheet_dicts(wb, "Engine Defaults & Scenarios"):
      db.merge(
          models.EngineDefault(
              parameter_name=_to_str(r["parameter_name"]),
              parameter_category=_to_str(r["parameter_category"]),
              value=_to_str(r["value"]),
              unit=_to_str(r.get("unit")),
              scenario_type=_to_str(r.get("scenario_type")),
              status=_to_str(r.get("status")),
              description_notes=_to_str(r.get("description_notes")),
          )
      )

    db.commit()
    print("All reference tables seeded successfully!")
  finally:
    db.close()


if __name__ == "__main__":
  run_seed()