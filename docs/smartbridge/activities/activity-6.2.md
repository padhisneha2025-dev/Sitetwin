# Activity 6.2 — Validation & Edge-Case Testing

- **Objective:** Prove SiteTwin fails safely and predictably on malformed, adversarial, missing, or stale inputs.
- **Requirement:** Test empty/oversized/unsupported/corrupt uploads, invalid dimensions, missing valuation rates, stale weather, bad LLM JSON, missing config, and missing API keys.
- **Implementation Approach:** Centralized image validation in `image_utils.py`, domain exceptions in `errors.py`, and exhaustive negative tests in `tests/edge/test_edge_cases.py`.
- **Source Files:** `tests/edge/test_edge_cases.py`, `backend/app/core/image_utils.py`, `backend/app/core/errors.py`
- **Tests Performed:** `python -m pytest -v` covering all edge cases on 2026-12-02.
- **Actual Verification Result:** All edge-case tests PASSED (`51 passed in 1.89s`).
- **Evidence:** [test_edge_cases.py](file:///c:/Users/padhi/Desktop/SiteTwin/tests/edge/test_edge_cases.py), [test-report.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/phase-6/test-report.md)
- **Limitations:** Automated edge tests simulate upstream failures with mocks rather than faulting live external servers.
- **Repository Path:** `docs/smartbridge/activities/activity-6.2.md`
- **Completion Status:** Completed
