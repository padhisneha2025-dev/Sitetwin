# Activity 4.3 — Context-Aware Reasoning & Feature Differentiation

- **Objective:** Tailor rules and AI prompts to each operational context instead of using one generic prompt for every task.
- **Requirement:** Differentiate concrete pour vs crane lift vs exterior painting weather thresholds, safety screening prompts, daily plan summaries, and general chatbot replies.
- **Implementation Approach:** Configured per-activity thresholds in `assumptions.yaml["weather"]["activities"]`; created feature-specific `SAFETY_PROMPT`, `DAILY` grounded summary prompt, and `CHAT_SYSTEM_PROMPT`.
- **Source Files:** `config/assumptions.yaml`, `backend/app/rules/weather_rules.py`, `backend/app/services/safety_service.py`, `backend/app/services/daily_service.py`, `backend/app/services/chat_service.py`
- **Tests Performed:** `tests/unit/test_weather_rules.py` (8 tests), `tests/unit/test_safety.py` (3 tests), `tests/unit/test_daily.py` (2 tests), `tests/unit/test_chat.py` (3 tests).
- **Actual Verification Result:** All 16 tests PASSED (`51 passed in 1.89s`).
- **Evidence:** [assumptions.yaml](file:///c:/Users/padhi/Desktop/SiteTwin/config/assumptions.yaml), [weather_rules.py](file:///c:/Users/padhi/Desktop/SiteTwin/backend/app/rules/weather_rules.py)
- **Limitations:** Activity weather thresholds are configurable defaults; site engineers should adjust YAML values for local codes.
- **Repository Path:** `docs/smartbridge/activities/activity-4.3.md`
- **Completion Status:** Completed
