# 00 — Scope Lock & Execution Plan (SiteTwin)

**Date Locked:** 2026-12-02  
**Deadline:** 2026-12-03 (Tomorrow — ~12–16 focused hours available)  
**Mode:** Solo (Sneha)  
**Problem Statement:** Fixed (Construction Intelligence & Risk Operations); Project title flexible (`SiteTwin`)  
**API Keys Available:** Gemini API key (`GEMINI_API_KEY`). No paid weather key (we will use **Open-Meteo**, a free, unauthenticated real weather API with timestamps and WMO weather codes, or switchable via config).
**Re-Plan Note (2026-12-02 10:06 IST):** Confirmed that SkillWallet Kanban Activities **5.1 (Construction Chatbot)** and **5.2 (Daily Site Assistant)** explicitly require live frontend + backend code connected to AI reasoning. Both are promoted into **Mandatory Scope** as lean vertical slices; Tier 3 remains strictly deferred to Roadmap.

---

## 1. Repository Audit (As of 2026-12-02 09:48 IST)

| Area | Current State | Notes / Risks |
|---|---|---|
| Workspace (`C:\Users\padhi\Desktop\SiteTwin`) | Empty directory | Zero existing code, config, tests, or docs |
| Git | `git 2.56.0.windows.2` installed; repo **not initialized** | Must run `git init`, create `.gitignore`, never commit `.env` |
| Python | `C:\Users\padhi\AppData\Local\Python\bin\python.exe` (`Python 3.15.0`, `pip 26.2.1`) | `python` / `py` on default PATH resolve to WindowsApps stubs and fail. Python 3.15 is bleeding-edge; some C-extension wheels (`opencv-python`, `numpy`, `pydantic-core`) must be verified immediately in M1. |
| Other tools | `uv`, `conda`, `node` not installed | Pure Python stack (FastAPI + Streamlit) fits cleanly with zero Node overhead |

---

## 2. Missing-Deliverables Report (For 100 Marks)

Currently **0% complete** across all SmartBridge evaluation buckets:
- **Team Evaluation (70 marks):**
  - Brainstorming & Ideation (10) — missing
  - Requirement Analysis (10) — missing
  - Project Design (15) — missing (architecture, DFD, sequence, ER, API spec, wireframes, provenance model)
  - Project Planning (5) — missing (backlog, sprint plan, Kanban map, DoD, risk register)
  - Project Development (15) — missing (working code + clean Git history)
  - Project Testing (5) — missing (unit, API, edge-case, performance logs)
  - Project Documentation (5) — missing (`README.md`, `instructions.md`, `agent.md`, usage guide, 15 activity docs)
  - Project Demonstration (5) — missing (5–7 min script, checklist, fallback plan, recorded video)
- **Individual Assessment (30 marks):** 60-minute MCQ exam — covered via `docs/learning/MCQ_BANK.md` and end-of-milestone quizzes.
- **Submission Channels:** Code ZIP on SkillWallet portal, Documentation Drive link (PDF/Doc export), Demo Video Drive link (verified logged-out), and all 18 SkillWallet Kanban cards moved to **Completed**.

---

## 3. Honest Time Budget & Tiered Scope Lock

> **Honest Reality Check:** With ~12–16 realistic working hours before Dec 3 submission, building all 7 required Kanban modules + docs + tests + demo is **very tight**, so we must keep every module **lean** (strictly enforcing its core contract, deterministic rules, and AI boundaries) and defer all Tier 3 items (Risk Register, SDNET2018/CRACK500 Evaluation Harness, Technical Report, RAG) to Post-Deadline Roadmap.

### Hours Available vs Hours Required

| Block | Estimated Hours | Scope |
|---|---:|---|
| M1: Git, venv, wheel check, hello-world FastAPI + Streamlit | 1.0 h | Mandatory |
| M2: Shared core (YAML config loader, Pydantic schemas, Evidence Ledger, SQLite rates, AI service, error handler) | 1.75 h | Mandatory |
| M3: Module 1 (Construction Planner) + Module 2 (Property Valuation) + UI + unit/API tests | 2.0 h | Mandatory |
| M4: Module 3 (Weather Advisory via Open-Meteo + rule engine) + boundary tests | 1.25 h | Mandatory |
| M5: Module 4 (Crack Observation via OpenCV) + Module 5 (Safety Check via Gemini Vision + Claim Verifier) | 2.25 h | Mandatory |
| M6: Module 6 (Daily Site Assistant: deterministic dependency/resource gaps + AI summary) + Module 7 (Construction Chatbot: central Gemini + history trimming, no RAG claims) | 2.0 h | Mandatory (Kanban 5.1 & 5.2) |
| M7: Integration + edge-case tests + latency measurement (`docs/testing/performance.md`) | 1.25 h | Mandatory |
| M8: SmartBridge Phase 1–6 docs, 15 activity sheets, traceability/Kanban matrices, README, demo rehearsal + recording | 2.75 h | Mandatory |
| **Total Mandatory (Tier 1 + Lean Tier 2)** | **14.25 h** | **Fits Dec 2–3 with strict timeboxing** |
| **Tier 3 (Risk Register, SDNET2018/CRACK500 Eval Harness, Tech Report, RAG)** | **+6–8 h** | **Deferred to Roadmap** |

### Tier Definitions & Definition of Done (DoD)

- **Mandatory Submission Scope (Tier 1 + Lean Tier 2 for Kanban 5.1 & 5.2):**
  - Shared Infrastructure: Config/Assumptions registry (`config/assumptions.yaml`), SQLite rate table (`data/sitetwin.db` seeded with `DEMO DATA` source + effective date), Evidence Ledger (`Provenance`: `OBSERVED | AI_PREDICTED | CALCULATED | EXTERNAL | UNCERTAIN`), Central Gemini AI Service, Claim Verifier, structured `ErrorResponse`.
  - 7 Core Modules (lean vertical slices: schema + service + API + UI + tests + activity doc):
    1. Construction Planner (deterministic)
    2. Property Valuation (deterministic, rate table, `INSUFFICIENT_DATA` fallback)
    3. Weather Advisory (Open-Meteo real API + GO/CAUTION/NO-GO rules)
    4. Crack Observation (OpenCV grayscale/CLAHE/edge/contour overlay + non-diagnostic warning)
    5. Safety Check (Gemini Vision + strict JSON schema + Claim Verifier + uncertainty on unclear images)
    6. Daily Site Assistant (deterministic dependency & resource-gap detection + AI summary that never alters inputs)
    7. Construction Chatbot (central Gemini service, history trimming, timeouts, safe fallback, labelled general info — no RAG claims)
  - **Submission DoD:** All 7 module endpoints return valid Pydantic contracts; Streamlit UI exercises all 7 modules cleanly; unit + API + edge-case pytest suite passes after final edit; measured latencies logged; all SmartBridge Phase 1–6 docs, 15 activity sheets, traceability & Kanban matrices, `README.md`, and 5–7 min demo script/recording completed; `.env` not committed; Sneha can explain every file.

- **Tier 3 (POST-DEADLINE ROADMAP — DOCUMENTED ONLY):**
  - Cross-Module Site Risk Register aggregator
  - Quantitative Evaluation Harness (`evaluation/` on SDNET2018/CRACK500 + labelled site safety photos)
  - `docs/evaluation/technical-report.md`
  - Document retrieval / RAG for Chatbot

---

## 4. Proposed Directory Structure

```text
SiteTwin/
├── .env.example
├── .gitignore
├── requirements.txt
├── README.md
├── instructions.md
├── agent.md
├── config/
│   └── assumptions.yaml          # Versioned thresholds, material factors, weather rules, model IDs
├── data/
│   ├── rates_seed.json           # DEMO DATA: regional sq-ft rates with source & effective date
│   └── sitetwin.db               # SQLite DB (rates + Evidence Ledger findings) [gitignored if runtime, or seeded]
├── backend/
│   └── app/
│       ├── __init__.py
│       ├── main.py               # FastAPI entrypoint + global error handlers
│       ├── core/
│       │   ├── config.py         # Settings (.env) + YAML assumptions loader
│       │   ├── errors.py         # Structured domain exceptions -> ErrorResponse
│       │   └── image_utils.py    # Content-based validation (magic bytes), size limit, safe decode
│       ├── db/
│       │   ├── database.py       # SQLite connection & table initialization
│       │   └── ledger.py         # Evidence Ledger persistence
│       ├── schemas/
│       │   ├── common.py         # Provenance, Evidence, Assumption, Warning, DataSource, Finding, ErrorResponse
│       │   ├── planner.py
│       │   ├── valuation.py
│       │   ├── weather.py
│       │   ├── crack.py
│       │   └── safety.py
│       ├── rules/
│       │   ├── verifier.py       # Deterministic Claim Verifier on AI outputs
│       │   └── weather_rules.py  # GO / CAUTION / NO-GO rule engine
│       ├── services/
│       │   ├── ai_service.py     # Central Gemini client (timeouts, retries, schema enforcement)
│       │   ├── planner_service.py
│       │   ├── valuation_service.py
│       │   ├── weather_service.py
│       │   ├── crack_service.py
│       │   └── safety_service.py
│       └── api/
│           └── routes.py         # Versioned /api/v1 endpoints
├── frontend/
│   ├── app.py                    # Streamlit shell + navigation + system health/provenance legend
│   └── pages/                    # Dedicated task-fitted views (or modular page functions)
├── tests/
│   ├── unit/
│   ├── api/
│   └── edge/
└── docs/
    ├── 00-scope-lock.md
    ├── smartbridge/
    │   ├── activity-traceability-matrix.md
    │   ├── assessment-evidence-matrix.md
    │   ├── skillwallet-kanban-map.md
    │   ├── submission-checklist.md
    │   └── activities/           # 1.1 through 6.3
    ├── phase-1/ ... phase-6/     # Ideation, Requirements, Design, Agile, Testing, Demo
    └── learning/
        ├── LEARNING_LOG.md
        └── MCQ_BANK.md
```

---

## 5. Architecture Proposal

- **Backend:** FastAPI + Pydantic v2 + Uvicorn. Every endpoint accepts/returns explicit typed contracts embedding `Finding` objects with `Provenance` (`OBSERVED`, `AI_PREDICTED`, `CALCULATED`, `EXTERNAL`, `UNCERTAIN`), `Evidence`, `Assumption`, and `Warning` lists.
- **Persistence:** SQLite (`sqlite3` from Python stdlib—zero extra driver dependency) stores editable valuation rates (with source, unit, effective date, demo flag) and the Evidence Ledger (`findings` table).
- **Config:** `config/assumptions.yaml` holds versioned engineering factors, weather thresholds, image size limits, and model config. `.env` holds only `GEMINI_API_KEY` and runtime overrides.
- **External Services:**
  - **Weather:** Open-Meteo REST API (`https://api.open-meteo.com/v1/forecast` + geocoding) via `httpx` — real meteorological data, no API key required, explicit retrieval timestamp + staleness validation.
  - **Vision AI:** `google-genai` SDK inside one central `ai_service.py`, wrapped by deterministic `verifier.py` (Claim Verifier) so AI never overrides rules or invents unverified measurements.
- **Computer Vision:** OpenCV (`opencv-python-headless` or `opencv-python`) + NumPy for grayscale, CLAHE contrast enhancement, Gaussian/bilateral denoise, Canny/adaptive edge detection, contour filtering, and annotated overlay returned as base64/bytes.
- **Frontend:** Streamlit communicating exclusively with FastAPI over HTTP, rendering provenance badges, source/timestamp cards, explicit "What this tool cannot determine" callouts, and empty/loading/error states.

---

## 6. Hour-by-Hour Execution Plan (Dec 2 – Dec 3, 2026)

### Day 1 — Dec 2 (Today, Target: ~9–10 hours)
- **10:00 – 11:00 (M1):** Initialize Git, create `.venv`, verify Python 3.15 wheel installs (`fastapi`, `uvicorn`, `pydantic`, `streamlit`, `opencv-python-headless`, `numpy`, `httpx`, `google-genai`, `pyyaml`, `pytest`), run hello-world `/health` + Streamlit check.
- **11:00 – 13:00 (M2):** Config loader, `common.py` Evidence Ledger schemas, SQLite setup, error handlers, central `ai_service.py` + `verifier.py`.
- **14:00 – 16:30 (M3):** Vertical slice 1 (Construction Planner) + Vertical slice 2 (Property Valuation) — Sneha writes core formulas & unit tests, API routes, Streamlit views.
- **16:30 – 18:00 (M4):** Vertical slice 3 (Weather Advisory with Open-Meteo + GO/CAUTION/NO-GO rules + boundary tests).
- **19:00 – 21:30 (M5):** Vertical slice 4 (Crack Observation OpenCV pipeline) + Vertical slice 5 (Safety Check Gemini Vision + Claim Verifier + image validation).

### Day 2 — Dec 3 (Submission Day, Target: ~4–5 hours)
- **09:00 – 10:30 (M7):** End-to-end integration tests, edge-case suite (empty/corrupt uploads, missing rates, stale weather, mocked bad LLM JSON), latency benchmark (`docs/testing/performance.md`).
- **10:30 – 12:30 (M8a):** Complete SmartBridge Phase 1–6 artifacts, all 15 activity docs, traceability & Kanban matrices, `README.md`.
- **12:30 – 14:00 (M8b):** UI walkthrough, capture screenshots, rehearse and record 5–7 min demo video, verify Drive links logged out, upload code ZIP to SkillWallet, move all Kanban cards to Completed, final MCQ mock quiz.

---

## 7. Risk Register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **Python 3.15 missing prebuilt wheels** (`opencv`, `numpy`, `pydantic-core`, `streamlit`) | High | High | Test `pip install` in M1 immediately. If wheels fail to build, install Python 3.12 (official binary) right away rather than debugging C++ compilers. |
| **Time overrun before Dec 3 deadline** | High | High | Strict Tier 1 lock; vertical slices; no Tier 3 coding; cut Tier 2 unless buffer exists. |
| **Gemini API rate limit / invalid JSON / network outage during demo** | Medium | High | Strict schema validation + 1 retry + predictable `UNCERTAIN`/error response; record clean demo video early + keep mocked offline fallback documented for testing. |
| **SkillWallet Kanban requires 5.1 (Chatbot) & 5.2 (Daily Assistant)** | Medium | Medium | Verify Kanban card titles today; keep Tier 2 lean slices ready as backup if required for card completion. |
| **Drive link permission error** | Medium | High | Explicitly test documentation & demo video Drive links in an incognito/logged-out browser before submission. |

---

## 8. Acceptance Criteria (All 7 Mandatory Modules)

1. **Construction Planner:** Accepts area (sq ft), floors, quality tier, building type; rejects invalid/negative inputs (`422`); outputs material quantities & preliminary cost breakdown sourced from `config/assumptions.yaml` with `CALCULATED` provenance and explicit *"preliminary estimate, not structural design"* disclaimer.
2. **Property Valuation:** Accepts location, area (sq ft), property age, condition; queries SQLite rate table; returns rate, range (`low`/`mid`/`high`), age adjustment, rate source/effective date, and `DEMO DATA` label when seeded; returns explicit `INSUFFICIENT_DATA` status (never invented rates) when location is missing.
3. **Weather Advisory:** Accepts city or lat/lon + construction activity (e.g., `concrete_pour`, `crane_lift`, `exterior_painting`); fetches live Open-Meteo data with retrieval timestamp (`EXTERNAL`); validates fields and staleness; applies YAML thresholds to output `GO` / `CAUTION` / `NO-GO` (`CALCULATED`) with triggered rules.
4. **Crack Observation:** Accepts PNG/JPEG upload validated by magic bytes & max size; runs grayscale -> CLAHE -> denoise -> edge/contour detection; filters noise regions; returns annotated overlay image + region summary (`OBSERVED` pixel metrics) + mandatory disclaimer that photos cannot determine structural safety and an engineer inspection is required.
5. **Safety Check:** Accepts site photo validated by content & size; calls Gemini Vision via `ai_service.py` expecting strict JSON; Claim Verifier rejects invented numbers, enforces `Evidence` per claim, downgrades unsupported claims to `UNCERTAIN`, and includes *"not a certified safety inspection"* disclaimer.
6. **Daily Site Assistant:** Accepts structured tasks, dependencies, and available resources; runs deterministic dependency & resource-gap detection (`CALCULATED`); optionally calls Gemini via `ai_service.py` to generate a concise site briefing (`AI_PREDICTED`) without ever altering input numbers or gaps.
7. **Construction Chatbot:** Accepts user query + recent chat history; trims history to configured window; calls centralized `ai_service.py` with timeout & predictable fallback; outputs answer labelled *"general information, not verified project data"* (no RAG claims).

---

## 9. 15-Activity Evidence Plan

| Activity | Title | Linked Milestone | Deliverable / Evidence |
|---|---|---|---|
| 1.1 | Functional requirements | M0/M8 | `docs/phase-2/requirements.md` + `instructions.md` |
| 1.2 | `requirements.txt` & environment | M1 | `requirements.txt`, `.env.example`, venv verification log |
| 2.1 | Safety image analysis | M5 | `safety_service.py`, `verifier.py`, tests, UI screenshot |
| 2.2 | Crack detection logic | M5 | `crack_service.py`, unit/edge tests, overlay screenshot |
| 3.1 | Construction planning logic | M3 | `planner_service.py`, `assumptions.yaml`, unit tests |
| 3.2 | Valuation engine | M3 | `valuation_service.py`, SQLite rates, missing-rate test |
| 4.1 | Multimodal AI integration | M2/M5 | `ai_service.py` + central model config + error handling |
| 4.2 | Structured output & data contracts | M2 | `schemas/common.py` + module schemas + Claim Verifier tests |
| 4.3 | Context-aware reasoning & feature differentiation | M4/M5 | Activity-specific weather rules + feature-specific prompts |
| 5.1 | Chatbot | M6 | `chat_service.py`, history trimming tests, UI screenshot |
| 5.2 | Daily Site Assistant | M6 | `daily_service.py`, dependency/gap unit tests, UI screenshot |
| 5.3 | Weather advisory | M4 | `weather_service.py`, `weather_rules.py`, boundary tests |
| 6.1 | Integration & end-to-end testing | M7 | `tests/api/` & integration test run output |
| 6.2 | Validation & edge-case testing | M7 | `tests/edge/` test run output (bad files, invalid inputs, timeouts) |
| 6.3 | Deployment readiness & documentation | M8 | `README.md`, `docs/testing/performance.md`, demo checklist & video |
