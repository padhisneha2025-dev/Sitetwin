# Activity 3.2 — Property Valuation Engine

- **Objective:** Estimate property valuation range from an auditable SQLite rate table without fabricating missing city prices.
- **Requirement:** Case-insensitive rate lookup, age depreciation cap and +/-10% band from config, explicit `DEMO DATA` label on seeded rows, and `INSUFFICIENT_DATA` on missing cities.
- **Implementation Approach:** Seeded `valuation_rates` from `data/rates_seed.json`, implemented `lookup_rate` + `compute_valuation` + `run_valuation` emitting `CALCULATED` or `UNCERTAIN`.
- **Source Files:** `backend/app/schemas/valuation.py`, `backend/app/services/valuation_service.py`, `backend/app/services/rate_service.py`, `backend/app/services/location_service.py`, `data/rates_seed.json`, `data/locations_seed.json`, `frontend/src/pages/PlannerAndValuationPages.tsx` (`ValuationPage`), `frontend/src/components/LocationSearchInput.tsx`
- **Tests Performed:** `tests/unit/test_valuation.py`, `tests/unit/test_location_service.py`, `tests/api/test_valuation_api.py`, `tests/api/test_workspace_and_admin.py`, `frontend/src/pages/ValuationPage.test.tsx`, `frontend/src/components/LocationSearchInput.test.tsx`.
- **Actual Verification Result:** All 4 tests PASSED (`51 passed in 1.89s`); median endpoint latency `12.65 ms`.
- **Evidence:** [valuation_service.py](file:///c:/Users/padhi/Desktop/SiteTwin/backend/app/services/valuation_service.py), [test_valuation.py](file:///c:/Users/padhi/Desktop/SiteTwin/tests/unit/test_valuation.py)
- **Limitations:** Seeded city rates are `DEMO DATA`; not a certified legal property appraisal.
- **Repository Path:** `docs/smartbridge/activities/activity-3.2.md`
- **Completion Status:** Completed
