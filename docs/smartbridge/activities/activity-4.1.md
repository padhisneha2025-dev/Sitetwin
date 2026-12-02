# Activity 4.1 — Multimodal AI Integration

- **Objective:** Centralize Gemini Vision and Text calls behind a single configurable service with timeouts, retries, and clean error handling.
- **Requirement:** No hardcoded model IDs or scattered SDK calls; support image bytes + prompt (`Part.from_bytes`) and offline mock injection.
- **Implementation Approach:** Built `ai_service.py` reading `model_id`, `timeout_seconds`, and `max_retries` from `config/assumptions.yaml` and `GEMINI_API_KEY` from `.env`, mapping missing keys to `503` and upstream errors to `502`.
- **Source Files:** `backend/app/services/ai_service.py`, `config/assumptions.yaml`, `backend/app/core/config.py`
- **Tests Performed:** `tests/unit/test_ai_service.py` (missing key `503`, retry recovery, repeated invalid JSON `502`) + mocked vision call in `test_safety.py`.
- **Actual Verification Result:** All 3 tests in `test_ai_service.py` PASSED (`51 passed in 1.89s`).
- **Evidence:** [ai_service.py](file:///c:/Users/padhi/Desktop/SiteTwin/backend/app/services/ai_service.py), [test_ai_service.py](file:///c:/Users/padhi/Desktop/SiteTwin/tests/unit/test_ai_service.py)
- **Limitations:** Requires valid `GEMINI_API_KEY` in `.env` and outbound internet for live inference; automated tests use mocked clients.
- **Repository Path:** `docs/smartbridge/activities/activity-4.1.md`
- **Completion Status:** Completed
