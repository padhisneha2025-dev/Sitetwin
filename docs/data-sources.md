# SiteTwin Data Sources & Attribution

## 1. Seeded Development Rates (`data/rates_seed.json`)
- **Cities:** Bengaluru, Chennai, Hyderabad, Pune.
- **Status:** `demo` (`is_demo = 1`, `effective_date: 2026-12-02`, labelled `DEMO DATA` across API responses, Findings, and UI badges).
- **Purpose:** Non-certified placeholder development baselines so automated tests and demo walkthroughs remain repeatable without inventing regional rates.

## 2. Importing Verified Local Rates (CLI + Admin UI)
SiteTwin refuses to guess or fabricate unverified regional rates. Verified city/district rates (for example Berhampur or Bhubaneswar once sourced from an official benchmark value or published market index) are loaded via either:
1. **Admin UI (`Settings -> Admin Console`):** Single-rate form or CSV upload (`POST /api/v1/admin/rates/import`).
2. **CLI Script:**
   ```powershell
   python scripts/import_rates_csv.py path\to\verified_rates.csv
   ```
   Use [rates_import_template.csv](../../data/rates_import_template.csv) with required columns:
   `location,rate_per_sqft,currency,source,effective_date,is_demo`
   Set `is_demo` to `0` (or `false`), provide an exact `YYYY-MM-DD` `effective_date`, and cite the real published source.

## 3. Rate Provenance States Shown in UI
- `verified`: Saved in SQLite `valuation_rates` with `is_demo = 0` and an explicit source + effective date (`CALCULATED`).
- `demo`: Seeded development rate with `is_demo = 1` (`DEMO DATA`).
- `user_supplied`: Ad-hoc estimate supplied inline by the user with a cited source (`UNCERTAIN`, `USER_SUPPLIED_RATE`).

## 4. Weather & Location Data
- **Open-Meteo Weather & Geocoding APIs:** Used for live current meteorological data and location hierarchy/coordinate resolution (`CC-BY-4.0` GeoNames attribution per Open-Meteo non-commercial terms; see `docs/decisions/003-location-geocoding-provider.md`).
