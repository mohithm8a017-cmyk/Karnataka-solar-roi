# Karnataka Rooftop Solar ROI Calculator 

A full-stack, source-backed rooftop solar sizing, financial projection, and DPDP-aligned installer lead capture web application built specifically for residential electricity consumers across **Karnataka, India**.https://karnataka-solar-roi-2026.vercel.app

**Built by:** [Mohith M](https://www.linkedin.com/in/mohith-m-51a01b384) · [GitHub](https://github.com/mohithm8a017-cmyk) · `mohith.m8a017@gmail.com`

> **Disclaimer:** Estimates only, not financial advice. Always verify current KERC tariff orders, ESCOM net-metering feasibility, and written EPC quotes before investing.

---

## Key Features

- **All 31 Karnataka Districts & 5 ESCOMs:** Covers **BESCOM, MESCOM, HESCOM, GESCOM, and CESC** with district dropdown search and 6-digit Karnataka pincode lookup (`1,335` pincodes).
- **Pre-Computed PVGIS-ERA5 Solar Yields & Monsoon Seasonality:** District-specific annual solar yield (`1,394–1,540 kWh/kWp/yr` at optimal tilt, `14%` system losses) plus 4 climate-zone monthly generation profiles (`Coastal Karnataka`, `Malnad`, `North Interior Karnataka`, `South Interior Karnataka`).
- **KERC FY2026–27 Tariff & 2026 DSPV Net-Metering Engine:**
  - Models LT-1 domestic energy charges, fixed charges (`₹150/kW`), FPPCA, P&G surcharge, and electricity duty (`9%`).
  - Reproduces real October 2026 BESCOM bills to the exact paisa in automated `pytest` validation suites.
  - Enforces KERC 2026 Distributed Solar PV monthly settlement rules and tiered export tariffs (`₹1.96`, `₹2.14`, `₹2.58/kWh` under PM Surya Ghar; `₹3.89/kWh` non-subsidized).
- **Gruha Jyothi Edge-Case Handling:** Dedicated opt-in toggle that switches input from rupee bill to monthly kWh units consumed and `FY2022–23` baseline average so subsidized bills are not misread as low consumption.
- **PM Surya Ghar Subsidy & Continuous CAPEX Tiers:** Calculates central subsidy (`₹30,000/kW` up to `2 kW` + `₹18,000` for the 3rd kW, capped at `₹78,000`) and continuous turnkey cost ranges.
- **25-Year Multi-Scenario Projections:** Side-by-side **Conservative (0%/yr)**, **Expected (3%/yr)**, and **Optimistic (5%/yr)** tariff escalation scenarios including `0.7%/yr` panel degradation, `1%` annual O&M, Year-12 inverter replacement (`15%`), interpolated payback period, NPV (`8%`), IRR, and cumulative cash-flow charts.
- **UN SDGs 7 & 13 Impact Tracking:** Tracks cumulative clean generation (`kWh`) and avoided emissions (`0.727 kg CO2/kWh`) across all calculations.
- **DPDP-Aligned Consented Lead Capture & Admin Inbox:** Optional quote request modal requiring un-ticked explicit consent with timestamp logging, plus a Basic-Auth protected `/admin/leads` dashboard.
- **Programmatic District SEO Pages:** Dedicated local guides at `/solar/karnataka/[district]`.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend:** FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, `pytest`
- **Database:** PostgreSQL (production) / SQLite (local development)
- **Reference Dataset:** `Karnataka_Solar_MVP_Dataset_V8_PVGIS.xlsx` + `karnataka_pincodes.csv`

---

## Repository Structure

```text
karnataka-solar-roi/
├── data/
│   ├── Karnataka_Solar_MVP_Dataset_V8_PVGIS.xlsx   # Verified yields, tariffs, subsidy & assumptions
│   └── karnataka_pincodes.csv                      # 1,335 Karnataka pincodes mapped to districts
├── backend/
│   ├── app/
│   │   ├── calc_engine.py      # Pure Python calculation engine (zero DB dependencies)
│   │   ├── crud.py             # Date-effective DB queries & impact counter updates
│   │   ├── database.py         # SQLAlchemy engine & session setup
│   │   ├── main.py             # FastAPI REST endpoints, rate limiting & Basic Auth
│   │   ├── models.py           # ORM models for reference tables, calculations & leads
│   │   └── schemas.py          # Pydantic request/response contracts
│   ├── tests/
│   │   ├── test_bill_validation.py   # Reproduces real BESCOM bills to the paisa
│   │   ├── test_calc_engine.py       # Unit & property tests for sizing, subsidy, NPV/IRR
│   │   └── test_api.py               # End-to-end FastAPI & lead consent tests
│   ├── alembic/                # Database migrations
│   ├── seed.py                 # Pure-Python Excel & CSV database seeder
│   ├── requirements.txt
│   └── .env.example
└── front/                      # Next.js App Router frontend
    ├── src/app/                # Pages: /, /results/[id], /solar/karnataka/[district], /methodology, /impact, /information, /privacy, /disclaimer, /admin/leads
    ├── src/components/         # Calculator, cash-flow chart, lead modal, glass UI shell
    ├── src/lib/                # API client, formatters, validation helpers
    ├── package.json
    └── .env.local.example
