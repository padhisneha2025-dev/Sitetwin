# Activity 3.1 — Construction Planning Logic

- **Objective:** Provide repeatable, config-driven preliminary material quantities and baseline cost estimation.
- **Requirement:** Reject invalid dimensions (`<= 0`, `NaN`), compute quantities from `config/assumptions.yaml`, tag `CALCULATED`, and disclaim structural design.
- **Implementation Approach:** Pure `calculate_plan` function reading `assumptions["planner"]` via `extract_numeric`, wrapped by `run_planner` to emit `Finding` + `Assumption` records to SQLite.
- **Source Files:** `backend/app/schemas/planner.py`, `backend/app/services/planner_service.py`, `config/assumptions.yaml`, `frontend/views/planner_view.py`
- **Tests Performed:** `tests/unit/test_planner.py` (7 tests including hand-calculated check & invalid parametrization) + `tests/api/test_planner_api.py` (API + Ledger round-trip + `422`).
- **Actual Verification Result:** All 8 tests PASSED (`51 passed in 1.89s`); median endpoint latency `12.62 ms`.
- **Evidence:** [planner_service.py](file:///c:/Users/padhi/Desktop/SiteTwin/backend/app/services/planner_service.py), [test_planner.py](file:///c:/Users/padhi/Desktop/SiteTwin/tests/unit/test_planner.py)
- **Limitations:** Preliminary residential thumb-rule factors only; not a structural BOQ or contractor tender quote.
- **Repository Path:** `docs/smartbridge/activities/activity-3.1.md`
- **Completion Status:** Completed
