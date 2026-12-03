# Hardcoding Audit (`docs/testing/hardcoding-audit.md`)

**Audit Completed:** 2026-12-03  
**Goal:** Zero hardcoded business rates, thresholds, dropdown options, model IDs, or fallback URLs outside `config/`, `data/`, and `.env`.  
**Automated Enforcement:** `tests/unit/test_guardrails.py` (blocks secret literals, literal rate tables, and forbidden blue/purple Tailwind classes or hex colors).

| ID | Finding | Previous Location | Resolution & Current Source | Status |
|---|---|---|---|---|
| HC-01 | Hardcoded quality tiers & numeric defaults in UI | `legacy/streamlit/views/planner_view.py` | Served live via `GET /api/v1/meta/options` from `config/assumptions.yaml["planner"]` into `PlannerPage` | Fixed |
| HC-02 | Hardcoded activity dropdown & `"Bengaluru"` | `legacy/streamlit/views/weather_view.py` | Served live via `GET /api/v1/meta/options` from `config/assumptions.yaml["weather"]["activities"]` | Fixed |
| HC-03 | Hardcoded default city `"Bengaluru"` in Valuation UI | `legacy/streamlit/views/valuation_view.py` | Dynamic `valuation_locations` list from SQLite `valuation_rates` via `/api/v1/meta/options` | Fixed |
| HC-04 | Hardcoded `_DEMO_TASKS` (`T1`, `T2`) & `workers=4` in UI | `legacy/streamlit/views/daily_view.py` | `DailyPage` loads real stored tasks from `project_tasks` via `workspaceApi.listTasks(projectId)` | Fixed |
| HC-05 | Hardcoded `Literal[...]` enums duplicating YAML keys in schemas | `backend/app/schemas/planner.py`, `weather.py` | Replaced with `str` validated dynamically against `load_assumptions()` keys | Fixed |
| HC-06 | Hardcoded `SEED_PATH = Path("data/rates_seed.json")` | `backend/app/db/database.py` | Moved to `Settings.seed_rates_path` (`SEED_RATES_PATH` in `.env.example`) | Fixed |
| HC-07 | Fallback CV defaults & kernel sizes `(8,8)`, `(5,5)`, `(3,3)` | `backend/app/services/crack_service.py` | Stored in `config/assumptions.yaml["crack"]` (`clahe_tile_grid`, `blur_kernel`, `dilate_kernel`, thresholds) | Fixed |
| HC-08 | Hardcoded `timeout=25.0` & UI API helper | `legacy/streamlit/components/ui_helpers.py` | Replaced by `frontend/src/api/client.ts` reading `VITE_API_BASE_URL` | Fixed |
| HC-09 | Missing `JWT_SECRET`, `CORS_ORIGINS`, `UPLOAD_DIR`, prod fail-fast | `backend/app/core/config.py` | Added typed `Settings` fields + `effective_jwt_secret()` failing fast in `production` | Fixed |
| HC-10 | Missing CI check for forbidden secrets/rates/blue-purple colors | `tests/` | Added `tests/unit/test_guardrails.py` scanning `backend/app/` and `frontend/src/` | Fixed |
