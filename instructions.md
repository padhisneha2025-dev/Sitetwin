# SiteTwin — Engineering Specification (`instructions.md`)

**Version:** 2.0 (UI/UX, Auth & De-Hardcoding Upgrade)  
**Scope Mode:** Path A — React + Vite + TS + Tailwind + Real FastAPI Auth + De-Hardcoding (Deadline: 2026-12-04, Solo: Sneha)  
**Core Differentiator:** Evidence-grounded construction operations where every module writes `Finding` objects with mandatory provenance (`OBSERVED | AI_PREDICTED | CALCULATED | EXTERNAL | UNCERTAIN`), deterministic Claim Verification guards AI outputs, and every record is isolated per authenticated user & project.

---

## 1. Overview & Problem Statement
Construction site teams often rely on disconnected spreadsheets, ad-hoc chats, and unverified AI prompts that hallucinate quantities, prices, weather, or structural safety claims. **SiteTwin** unifies preliminary planning, rate-backed valuation, weather-gated activity advisories, computer-vision crack observation, and multimodal safety checks behind one shared **Evidence Ledger** and strict **Claim Verifier** ("use AI for interpretation, code for calculation").

## 2. Objectives
1. Deliver deterministic, config-driven engineering estimates (Construction Planner, Property Valuation) without hardcoded magic numbers.
2. Integrate real meteorological data (Open-Meteo) with explicit staleness and boundary-tested GO / CAUTION / NO-GO activity rules.
3. Combine classical computer vision (OpenCV crack observation) and multimodal Gemini Vision (site safety check) with explicit limitations and non-diagnostic disclaimers.
4. Enforce schema-validated data contracts, traceable provenance (`Finding`), and repeatable tests across unit, API, and edge cases.
5. Fulfill all SmartBridge Phase 1–6 and 15-activity evidence requirements honestly.

## 3. Target Users
- **Site Engineer / Project Coordinator:** Checks weather GO/NO-GO before concrete pours or crane lifts, logs crack and safety photo observations.
- **Estimator / Owner:** Runs preliminary material/cost baselines and transparent rate-backed property valuation checks.
- **Evaluator / Reviewer:** Inspects traceable provenance, assumptions, data sources, and test evidence.

## 4. Functional Requirements (Tier 1 In-Scope; Tier 2–3 Roadmap)
- **FR-1 Construction Planner (Tier 1):** Calculate preliminary concrete, steel, brick, cement, sand, aggregate quantities, estimated cost breakdown, and phase durations from `config/assumptions.yaml`.
- **FR-2 Property Valuation (Tier 1):** Lookup regional sq-ft rates from SQLite (`data/sitetwin.db`), apply age/condition adjustments from config, label seeded rates `DEMO DATA`, and return `INSUFFICIENT_DATA` if no rate exists.
- **FR-3 Weather Advisory (Tier 1):** Query Open-Meteo API by city/coordinates, validate response fields and timestamp staleness, evaluate activity-specific GO/CAUTION/NO-GO rules from config.
- **FR-4 Crack Observation (Tier 1):** Validate uploaded image by magic bytes and size; run grayscale -> CLAHE -> denoise -> edge/contour filtering; produce overlay image and region counts with structural-engineer referral warning.
- **FR-5 Safety Check (Tier 1):** Validate uploaded image; call Gemini Vision via centralized `ai_service.py` with structured JSON schema; pass response through `verifier.py` to downgrade ungrounded claims to `UNCERTAIN` and strip unverified numbers.
- **FR-6 Daily Site Assistant (In Scope — Kanban 5.2):** Deterministic task dependency & resource-gap detection plus AI-generated executive summary via `ai_service.py` (AI summarizes only; never modifies structured inputs or gaps).
- **FR-7 Construction Chatbot (In Scope — Kanban 5.1):** Centralized Gemini chat with history trimming, timeouts, and safe fallback; labelled *"general information, not verified project data"* (no RAG claims).
- **FR-8 Cross-Module Risk Register & Eval Harness (Tier 3 — Roadmap):** Aggregate findings across modules; benchmark OpenCV & Vision accuracy on public datasets.

## 5. Non-Functional Requirements
- **NFR-1 Traceability:** Every module output includes `Finding` records with `Provenance`, `Evidence`, `Assumption` version, and `Warning` list.
- **NFR-2 Reliability & Safety:** Invalid inputs return structured `ErrorResponse` (400/422/502/504); LLM timeouts or malformed JSON trigger bounded retry then predictable fallback/error.
- **NFR-3 Security:** Secrets only in `.env` (never committed, never logged). Image uploads checked by content header, size cap, and safe decode.
- **NFR-4 Maintainability:** All business rates, thresholds, model IDs, and coefficients live in `config/assumptions.yaml` or SQLite, never hardcoded in service functions.

## 6. Architecture & Stack
- **API Layer:** FastAPI + Pydantic v2 + Uvicorn (`backend/app/api/`, `backend/app/main.py`) with CORS lock, security headers, and RBAC (`require_role`)
- **UI Layer:** React + Vite + TypeScript + Tailwind CSS + Recharts (`frontend/`) using a **"Site control room at dusk" glassmorphism design system** (warm graphite `#151311`, frosted glass tokens, safety-amber `#f59e0b` & brass `#c9a66b`, strictly zero blue/purple/violet/indigo); legacy Streamlit UI archived under `legacy/streamlit/` until parity
- **Auth & Isolation:** `users`, `projects`, `project_members`, `project_tasks`, `refresh_tokens`, `audit_log`; Argon2/bcrypt password hashing, login lockout, JWT access + httpOnly refresh cookies
- **Domain Services & Rules:** `backend/app/services/`, `backend/app/rules/`
- **AI Integration:** Single centralized `backend/app/services/ai_service.py` using `google-genai`, reading model ID, timeout, and retry settings from config.
- **Computer Vision:** `opencv-python-headless` + `numpy`
- **Storage:** SQLite (`sqlite3`) for users, projects, tasks, valuation rates, audit log, and Evidence Ledger (`findings`)
- **Configuration:** YAML (`config/assumptions.yaml`) + `.env` (`GEMINI_API_KEY`, `JWT_SECRET`, `CORS_ORIGINS`, `UPLOAD_DIR`, `VITE_API_BASE_URL`)
- **Testing:** `pytest` across `tests/unit/`, `tests/api/`, `tests/edge/`, auth & cross-user isolation tests, CI no-hardcoding guard, plus Vitest/Playwright/axe frontend checks

## 7. Shared Data Contracts (`backend/app/schemas/common.py`)
- `Provenance`: `OBSERVED | AI_PREDICTED | CALCULATED | EXTERNAL | UNCERTAIN`
- `Evidence`: `source_type`, `reference`, `detail`, `timestamp`
- `Assumption`: `id`, `value`, `unit`, `description`, `source`, `version`
- `Warning`: `code`, `message`, `severity`
- `DataSource`: `name`, `is_demo`, `effective_date`, `retrieved_at`
- `Finding`: `id`, `module`, `claim`, `provenance`, `evidence`, `assumptions_used`, `confidence`, `warnings`
- `ErrorResponse`: `error_code`, `message`, `detail`, `request_id`

## 8. Error Handling & Security Rules
- Validate image uploads by magic bytes (PNG/JPEG) + byte size limit before OpenCV or Gemini calls.
- Reject empty, negative, or out-of-bounds engineering dimensions at Pydantic schema boundary.
- Never mask missing data: missing valuation rate -> `INSUFFICIENT_DATA`; unreachable weather API -> `502`/`503` structured error; invalid Gemini JSON after retry -> safe fallback or `502` structured error.

## 9. Testing, Deployment & SmartBridge Mapping
- Unit tests verify deterministic math, weather rule boundaries, Claim Verifier downgrades, and missing-rate behavior.
- API & edge-case tests verify FastAPI contracts, invalid uploads, timeouts, and mocked vs live provider tests (clearly separated).
- Performance latencies (median of N runs) are recorded in `docs/testing/performance.md`.
- SmartBridge 15 activities and 18 Kanban cards are tracked in `docs/smartbridge/activity-traceability-matrix.md` and `docs/smartbridge/skillwallet-kanban-map.md`.

## 10. Explicit Limitations & Disclaimers
- Planner outputs are preliminary estimates, **not** structural engineering designs.
- Valuation outputs are rate-table estimates (seeded with `DEMO DATA`), **not** certified appraisals.
- Crack Observation detects visual edge/contour patterns only; photos **cannot** determine structural safety.
- Safety Check is an AI-assisted review, **not** a certified site safety inspection.
- No custom ML model training or RAG pipeline exists in Tier 1.
