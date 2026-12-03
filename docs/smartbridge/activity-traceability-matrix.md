# SmartBridge Activity Traceability Matrix (15 Activities)

**Verification Snapshot:** `python -m pytest -v` -> **62 passed in 8.41s** (`2026-12-03`) | `vitest run` -> **3 passed** | `npm run build` -> **0 TS errors** | Benchmark: [performance.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/testing/performance.md)

| Activity | Title | Doc Path | Core Source Files | Test Files | Status |
|---|---|---|---|---|---|
| 1.1 | Functional requirements | `docs/smartbridge/activities/activity-1.1.md` | `docs/phase-2/requirements.md`, `instructions.md` | — | Completed |
| 1.2 | `requirements.txt` & environment | `docs/smartbridge/activities/activity-1.2.md` | `requirements.txt`, `.env.example`, `pytest.ini` | `tests/api/test_health.py`, `test_config.py` | Completed |
| 2.1 | Safety image analysis | `docs/smartbridge/activities/activity-2.1.md` | `safety_service.py`, `schemas/safety.py`, `safety_view.py` | `test_safety.py`, `test_remaining_apis.py` | Completed |
| 2.2 | Crack detection logic | `docs/smartbridge/activities/activity-2.2.md` | `crack_service.py`, `image_utils.py`, `crack_view.py` | `test_crack.py`, `test_crack_api.py` | Completed |
| 3.1 | Construction planning logic | `docs/smartbridge/activities/activity-3.1.md` | `planner_service.py`, `schemas/planner.py`, `planner_view.py` | `test_planner.py`, `test_planner_api.py` | Completed |
| 3.2 | Valuation engine | `docs/smartbridge/activities/activity-3.2.md` | `valuation_service.py`, `database.py`, `rates_seed.json`, `valuation_view.py` | `test_valuation.py`, `test_valuation_api.py` | Completed |
| 4.1 | Multimodal AI integration | `docs/smartbridge/activities/activity-4.1.md` | `ai_service.py`, `config/assumptions.yaml` | `test_ai_service.py` | Completed |
| 4.2 | Structured output & data contracts | `docs/smartbridge/activities/activity-4.2.md` | `schemas/common.py`, `verifier.py`, `ledger.py` | `test_schemas.py`, `test_verifier.py`, `test_ledger.py` | Completed |
| 4.3 | Context-aware reasoning | `docs/smartbridge/activities/activity-4.3.md` | `weather_rules.py`, `safety_service.py`, `daily_service.py`, `chat_service.py` | `test_weather_rules.py`, `test_safety.py` | Completed |
| 5.1 | Chatbot | `docs/smartbridge/activities/activity-5.1.md` | `chat_service.py`, `schemas/chat.py`, `chat_view.py` | `test_chat.py`, `test_remaining_apis.py` | Completed |
| 5.2 | Daily Site Assistant | `docs/smartbridge/activities/activity-5.2.md` | `daily_service.py`, `schemas/daily.py`, `daily_view.py` | `test_daily.py`, `test_remaining_apis.py` | Completed |
| 5.3 | Weather advisory | `docs/smartbridge/activities/activity-5.3.md` | `weather_service.py`, `weather_rules.py`, `weather_view.py` | `test_weather_rules.py`, `test_weather_api.py` | Completed |
| 6.1 | Integration & E2E testing | `docs/smartbridge/activities/activity-6.1.md` | `backend/app/api/routes.py`, `backend/app/main.py` | `tests/api/*.py` | Completed |
| 6.2 | Validation & edge-case testing | `docs/smartbridge/activities/activity-6.2.md` | `core/errors.py`, `core/image_utils.py`, `verifier.py` | `tests/edge/test_edge_cases.py` | Completed |
| 6.3 | Deployment readiness & docs | `docs/smartbridge/activities/activity-6.3.md` | `README.md`, `docs/testing/performance.md`, `docs/demonstration/demo-script.md` | `scripts/benchmark_endpoints.py` | Completed |
