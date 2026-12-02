# SiteTwin — Evidence-Grounded Construction Intelligence & Risk Operations Platform

**SiteTwin** is a construction-operations prototype built with **FastAPI**, **Pydantic v2**, **OpenCV**, **SQLite**, **Streamlit**, and **Google Gemini** (`google-genai`).  
Its core principle is **use AI for interpretation, deterministic code for calculation** — every module emits typed `Finding` records with explicit `Provenance` (`OBSERVED | AI_PREDICTED | CALCULATED | EXTERNAL | UNCERTAIN`) and deterministic **Claim Verification** guardrails.

---

## Implemented Modules (7/7)

1. **Construction Planner** (`POST /api/v1/planner`) — Deterministic material quantities (`cement_bags`, `steel_kg`, `sand_cft`, `aggregate_cft`) and baseline INR cost from versioned `config/assumptions.yaml` (`CALCULATED`). *Preliminary estimate only — not a structural design.*
2. **Property Valuation** (`POST /api/v1/valuation`) — Case-insensitive SQLite rate lookup (`data/rates_seed.json`, explicitly labelled `DEMO DATA`), age depreciation cap, and +/-10% band (`CALCULATED`). Returns explicit `INSUFFICIENT_DATA` (`UNCERTAIN`) for unseeded locations instead of inventing rates.
3. **Weather Advisory** (`POST /api/v1/weather`) — Live **Open-Meteo** geocoding + current conditions (`EXTERNAL`) evaluated against activity-specific `GO / CAUTION / NO-GO` rules (`concrete_pour`, `crane_lift`, `exterior_painting`) including observation staleness checks (`CALCULATED`).
4. **Crack Observation** (`POST /api/v1/crack`) — Magic-byte validated image upload -> OpenCV `grayscale -> CLAHE -> GaussianBlur -> Canny -> dilate -> findContours` pipeline returning bounding-box overlay PNG and `OBSERVED` pixel metrics. *Photos cannot establish structural safety; consult a structural engineer.*
5. **Safety Check** (`POST /api/v1/safety`) — Magic-byte validated photo upload -> centralized Gemini Vision (`generate_structured`) -> `verify_ai_finding` Claim Verifier downgrading ungrounded, numeric-inventing, or unclear-image claims to `UNCERTAIN`. *Not a certified safety inspection.*
6. **Daily Site Assistant** (`POST /api/v1/daily-assistant`) — Deterministic task dependency and per-task resource-gap analyzer (`CALCULATED`) with optional Gemini executive summary (`AI_PREDICTED`) and graceful `UNCERTAIN` fallback if AI is offline.
7. **Construction Chatbot** (`POST /api/v1/chat`) — Centralized Gemini general assistant with sliding-window history trimming (`max_chat_history_turns`). *General information only — no RAG document retrieval.*

Shared **Evidence Ledger** (`GET /api/v1/ledger`) persists `Finding` records across all modules in SQLite.

---

## Setup & Run (Windows Conda `sitetwin` — Python 3.11.18)

1. **Activate environment:**
   ```powershell
   conda activate sitetwin
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` and set `GEMINI_API_KEY`:
   ```powershell
   Copy-Item .env.example .env
   ```
   *(Never commit `.env` to Git.)*
3. **Start FastAPI backend:**
   ```powershell
   python -m uvicorn backend.app.main:app --reload
   ```
   OpenAPI Swagger docs: `http://127.0.0.1:8000/docs`
4. **Start Streamlit frontend (in a second terminal):**
   ```powershell
   conda activate sitetwin
   python -m streamlit run frontend/app.py
   ```

---

## Verification Status (Observed 2026-12-02)

- **Automated Test Suite (`python -m pytest -v`):** **51 passed in 1.89s** across `tests/unit/`, `tests/api/`, and `tests/edge/`.
  - *Note:* External Open-Meteo and Gemini calls in the automated `pytest` suite are mocked via dependency injection/`monkeypatch` so tests run deterministically offline; live API behavior is verified separately when `.env` is configured.
- **Endpoint Median Latency (`python scripts/benchmark_endpoints.py`):** `2.27 ms` (`GET /health`) to `18.62 ms` (`POST /api/v1/crack`) across 5 runs per endpoint (see [performance.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/testing/performance.md)).

---

## Explicit Limitations & Post-Deadline Roadmap

- **Not Certified Engineering/Appraisal Software:** All outputs include mandatory non-certified disclaimers; seeded rates are `DEMO DATA`.
- **No Custom ML Training or RAG:** Crack detection uses classical OpenCV edge/contour heuristics; Chatbot uses general Gemini prompting without document retrieval.
- **Post-Deadline Roadmap (Tier 3):** Cross-Module Site Risk Register aggregator, quantitative benchmark on SDNET2018/CRACK500 (`evaluation/`), `technical-report.md`, and optional local RAG retrieval.

---

## Documentation Index
- Engineering Spec: [instructions.md](file:///c:/Users/padhi/Desktop/SiteTwin/instructions.md) | Mentor Rules: [agent.md](file:///c:/Users/padhi/Desktop/SiteTwin/agent.md) | Scope Lock: [00-scope-lock.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/00-scope-lock.md)
- SmartBridge Phases: [Phase 1 Ideation](file:///c:/Users/padhi/Desktop/SiteTwin/docs/phase-1/ideation.md) · [Phase 2 Requirements](file:///c:/Users/padhi/Desktop/SiteTwin/docs/phase-2/requirements.md) · [Phase 3 Design](file:///c:/Users/padhi/Desktop/SiteTwin/docs/phase-3/design.md) · [Phase 4 Agile](file:///c:/Users/padhi/Desktop/SiteTwin/docs/phase-4/agile-planning.md) · [Phase 6 Test Report](file:///c:/Users/padhi/Desktop/SiteTwin/docs/phase-6/test-report.md) · [Demo Script](file:///c:/Users/padhi/Desktop/SiteTwin/docs/demonstration/demo-script.md)
- SmartBridge Matrices: [Activity Traceability](file:///c:/Users/padhi/Desktop/SiteTwin/docs/smartbridge/activity-traceability-matrix.md) · [Assessment Matrix](file:///c:/Users/padhi/Desktop/SiteTwin/docs/smartbridge/assessment-evidence-matrix.md) · [Kanban Map](file:///c:/Users/padhi/Desktop/SiteTwin/docs/smartbridge/skillwallet-kanban-map.md) · [Submission Checklist](file:///c:/Users/padhi/Desktop/SiteTwin/docs/smartbridge/submission-checklist.md)
