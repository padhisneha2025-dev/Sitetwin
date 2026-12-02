# Phase 6 — Functional, Edge-Case & Performance Test Report

**Date Executed:** 2026-12-02  
**Command:** `python -m pytest -v` (in `sitetwin` Conda env, `Python 3.11.18`, `pytest 9.2.0`)  
**Actual Observed Result:** **51 passed in 1.89s** (0 failed, 0 skipped).

---

## 1. Test Coverage Summary (Mocked vs Deterministic)

| Suite File | Category | Provider Mode | Tests | Observed Status |
|---|---|---|---:|---|
| `tests/api/test_health.py` | API Liveness | Local | 1 | 1 PASSED |
| `tests/unit/test_config.py` | Config & Settings | Local | 2 | 2 PASSED |
| `tests/unit/test_schemas.py` | Data Contracts | Local | 2 | 2 PASSED |
| `tests/unit/test_ledger.py` | SQLite Ledger | Local (`tmp_path`) | 1 | 1 PASSED |
| `tests/unit/test_verifier.py` | Claim Verifier | Deterministic | 3 | 3 PASSED |
| `tests/unit/test_ai_service.py` | AI Retry / Schema / Key | Mocked Gemini | 3 | 3 PASSED |
| `tests/unit/test_planner.py` | Planner Math & Ledger | Deterministic | 7 | 7 PASSED |
| `tests/api/test_planner_api.py` | Planner & Ledger API | Local | 1 | 1 PASSED |
| `tests/unit/test_valuation.py` | Valuation & Missing Rate | Deterministic + SQLite | 3 | 3 PASSED |
| `tests/api/test_valuation_api.py` | Valuation API | Local | 1 | 1 PASSED |
| `tests/unit/test_weather_rules.py` | Weather Boundaries | Deterministic | 8 | 8 PASSED |
| `tests/api/test_weather_api.py` | Weather Service & API | Mocked Open-Meteo | 3 | 3 PASSED |
| `tests/unit/test_crack.py` | OpenCV & Magic Bytes | Deterministic | 3 | 3 PASSED |
| `tests/api/test_crack_api.py` | Crack Upload API | Local | 1 | 1 PASSED |
| `tests/unit/test_safety.py` | Safety Verifier & Vision | Mocked Gemini | 3 | 3 PASSED |
| `tests/unit/test_daily.py` | Daily Plan & Fallback | Deterministic + Mocked AI | 2 | 2 PASSED |
| `tests/unit/test_chat.py` | History Trim & Fallback | Mocked Gemini | 3 | 3 PASSED |
| `tests/api/test_remaining_apis.py` | Safety, Daily, Chat APIs | Mocked Gemini | 1 | 1 PASSED |
| `tests/edge/test_edge_cases.py` | Edge & Security Cases | Mixed (Local + Mocked) | 3 | 3 PASSED |
| **Total** | | | **51** | **51 PASSED (100%)** |

*(Note: During development on 2026-12-02, an initial live Open-Meteo call also succeeded before `weather_service.py`'s `http_get` default-argument bug was fixed and isolated to mocked testing.)*

## 2. Edge-Case Verification Matrix
- Empty upload (`b""`) -> `400 EMPTY_IMAGE` (PASS)
- Oversized upload (`> 5,242,880 bytes`) -> `413 IMAGE_TOO_LARGE` (PASS)
- Spoofed file extension (`GIF89a...` text/header) -> `400 UNSUPPORTED_IMAGE_TYPE` (PASS)
- Corrupt PNG header payload -> `400 CORRUPT_IMAGE` (PASS)
- Missing `assumptions.yaml` -> `FileNotFoundError` (PASS)
- Stale weather observation (`95 min > 60 min`) -> `CAUTION` with staleness reason (PASS)
- Invalid planner inputs (`0`, `-500`, `NaN`, unknown tier `"luxury"`/`"gold"`) -> `ValueError` / `422` (PASS)
- Missing valuation city (`"Atlantis"` / `"Mars"`) -> `INSUFFICIENT_DATA` (`Provenance.UNCERTAIN`) (PASS)
- Missing `GEMINI_API_KEY` -> `503 AI_NOT_CONFIGURED` (and graceful `UNCERTAIN` fallback in Daily/Chat) (PASS)
- Invalid LLM JSON after retry -> `502 AI_INVALID_JSON` (PASS)

## 3. Performance Measurements
See [docs/testing/performance.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/testing/performance.md) (`2.27 ms` to `18.62 ms` median across 5 runs per endpoint).
