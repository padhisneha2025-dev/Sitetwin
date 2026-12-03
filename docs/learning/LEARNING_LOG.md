# SiteTwin — Learning Log (`LEARNING_LOG.md`)

Tracks concepts learned, mistakes caught and fixed, and viva/interview questions Sneha can answer with confidence.

---

## Milestone 0 — Audit & Scope Lock (2026-12-02)
- **Concepts:** Vertical slices vs horizontal half-built layers; Scope Lock under tight deadlines; Provenance classes (`OBSERVED`, `AI_PREDICTED`, `CALCULATED`, `EXTERNAL`, `UNCERTAIN`) and why separating deterministic math from LLM interpretation prevents hallucinations.
- **Environment Discovery:** Default Windows `python` / `py` alias pointed to blocked WindowsApps stubs; real Python 3.15 interpreter lives at `C:\Users\padhi\AppData\Local\Python\bin\python.exe`.
- **Questions Sneha Can Answer:**
  1. Why do we use Open-Meteo instead of hardcoding weather or faking an API response?
  2. Why is Tier 1 locked before writing any module code?

## Milestone 1 — Environment & Walking Skeleton (In Progress)
- **Concepts:** Git initialization, Python `.venv` isolation, `.gitignore` vs `.env.example` secret hygiene, minimal justified dependency selection (`requirements.txt`).
- **Completed:** Initialized `.git`, created `.venv` (`Python 3.15.0`), upgraded `pip` to `26.3`, verified ownership check on secret hygiene and `requirements.txt` choices.
- **Environment Fix:** Windows Application Control blocked `.venv\Scripts\pip.exe` and `.venv` Python 3.15 NumPy `.pyd` DLLs; switched to pre-existing `sitetwin` Conda environment (`Python 3.11.18`), where `python -m pytest` passed `tests/api/test_health.py` (1 passed).
- **Concepts Learned:** Red-Green TDD cycle (`test_health.py` failed before `main.py`, passed after); single source of truth (`app.version`); timezone-aware UTC timestamps (`datetime.now(timezone.utc)`); `httpx` fail-fast timeouts and `raise_for_status()`.
- **Milestone 1 Quiz:** 5/5 (100% — secret hygiene, environment isolation, FastAPI 422 validation, Agile DoD, deterministic vs LLM separation).

## Milestone 2 — Shared Infrastructure & Evidence Spine (Done — 12/12 tests passing)
- **Concepts:** Externalized versioned configuration (`assumptions.yaml` + `.env`), Evidence Ledger (`Finding` + `Provenance`), `default_factory`, `(str, Enum)` JSON serialization, FastAPI `AppError` -> `ErrorResponse` exception handler, SQLite `closing()` & parameterized `?` queries, `model_copy(update=...)`, regex Claim Verifier (`re.IGNORECASE` pitfall), Dependency Injection (`client=None`) in `ai_service.py`, and clearing `@lru_cache` before/after tests.
- **Milestone 2 Quiz:** 5/5 (100% — `default_factory`, SQLite `closing()`, parameterized queries, ungrounded claim downgrade, DI mocking).


## Milestone 3 — Construction Planner & Property Valuation (Done — API + UI + Tests)
- **Concepts:** Pure calculation functions vs I/O wrappers, `allow_inf_nan=False`, `math.isfinite`, `isinstance(x, bool)` in Python, `TestClient` `lifespan` context manager, pagination bounds (`Query(ge=1, le=200)`), `sys.path` in Streamlit, DRY helper extraction (`extract_numeric`), `INSUFFICIENT_DATA` vs fabricating estimates, explicit `DEMO DATA` disclosures.


## Milestone 4 — Weather Advisory (Done — Open-Meteo + Rule Engine + UI + Tests)
- **Concepts:** Separating `EXTERNAL` observation findings from `CALCULATED` decision findings; UTC timezone alignment (`timezone=GMT`) for staleness checks; boundary-value testing (`24.9` vs `25.0`, `60.0` vs `61.0`); mapping upstream timeouts to `504` and bad responses to `502`.


## Milestone 5 — Crack Observation & Safety Check (Done — OpenCV + Gemini Vision + UI + Tests)
- **Concepts:** Magic-byte image validation vs spoofable filename extensions; OpenCV pipeline (`BGR2GRAY` -> `CLAHE` -> `GaussianBlur` -> `Canny` -> `dilate` -> `findContours` -> bounding box copy); multimodal Gemini Vision (`types.Part.from_bytes` + `response_schema`); downgrading `unclear` images and ungrounded claims to `UNCERTAIN` via `verify_ai_finding`.


## Milestone 6 — Daily Site Assistant & Construction Chatbot (Done — Kanban 5.1 & 5.2)
- **Concepts:** Graceful degradation (keeping deterministic `CALCULATED` task readiness alive even if Gemini summary fails); prompt grounding without altering inputs; sliding-window chat history trimming (`max_turns * 2`); explicit honesty ("no RAG retrieval").


## Milestones 7 & 8 — QA, Benchmarking & Documentation (2026-12-02)
- **Concepts:** Edge-case test coverage (magic-byte spoofing, oversized `413`, corrupt payloads, `NaN`, stale weather, bad LLM JSON `502`, missing config), `sys.path` in standalone `scripts/`, median latency benchmarking (`time.perf_counter()`), honest separation of mocked vs live provider tests, full SmartBridge Phase 1–6 traceability.
- **Verification:** `python -m pytest -v` -> **51 passed in 1.89s**; `scripts/benchmark_endpoints.py` -> `2.27 ms` to `18.62 ms` median across 5 runs per endpoint.


## Upgrade Sprint — Glassmorphism React UI, Real Auth & De-Hardcoding (2026-12-03)
- **Concepts:** CSS custom property design tokens (`--st-*`), WCAG button contrast (`--st-on-accent`), `backdrop-filter` + reduce-transparency fallbacks, React `props` vs `state`, `useEffect` cleanup (`active = true`), `scrypt` vs encryption, `httpOnly` + `SameSite` cookies vs `localStorage`, timing side-channel defense (`hmac.compare_digest`), mass-assignment defense (`role="site_manager"`), CORS allowlists with credentials, SQLite `PRAGMA foreign_keys = ON`, idempotent schema migration, and CI colour/hardcoding guardrail tests.
- **Verification:** `python -m pytest -v` -> **62 passed in 8.41s**; `npx vitest run` -> **3 passed**; `npm run build` -> **0 TS errors in 799ms**.