# SiteTwin — Evidence-Grounded Construction Intelligence & Risk Operations Platform

**SiteTwin** is a full-stack construction-operations platform built with **FastAPI**, **Pydantic v2**, **SQLite**, **OpenCV**, **Google Gemini** (`google-genai`), and a **"Site control room at dusk"** **React + Vite + TypeScript + Tailwind CSS** glassmorphism frontend (`frontend/`).

Its core architecture enforces **use AI for interpretation, deterministic code for calculation** — every tool emits typed `Finding` records with mandatory `Provenance` (`OBSERVED | AI_PREDICTED | CALCULATED | EXTERNAL | UNCERTAIN`), guarded by deterministic **Claim Verification** and isolated per authenticated user and project.

---

## Implemented Modules & Platform Capabilities

1. **Authentication, RBAC & Project Isolation (`/api/v1/auth/*`, `/api/v1/projects/*`):**
   - Salted memory-hard `hashlib.scrypt` password hashing (ADR-002), short-lived HS256 JWT access tokens in memory, and rotated `httpOnly` `SameSite=lax` refresh cookies.
   - Login rate-limiting & account lockout (`429`), uniform error messages preventing account enumeration, `require_role("admin" | "site_manager" | "viewer")`, and strict per-user/per-project ownership checks (`403` on cross-user access).
   - Documented admin bootstrap CLI (`scripts/create_admin.py`) — zero default admin passwords in source.
   - Honest unconfigured states for email password reset (`not_configured`) and Google OAuth (`configured: false` unless `.env` credentials exist).
2. **Construction Planner (`POST /api/v1/planner`):** Config-driven material & baseline cost estimation (`CALCULATED`), dynamically loaded from `config/assumptions.yaml` via `/api/v1/meta/options`. *Preliminary estimate only — not a structural design.*
3. **Property Valuation (`POST /api/v1/valuation`):** SQLite rate lookup (`data/rates_seed.json`, `DEMO DATA`), age depreciation cap, and explicit `INSUFFICIENT_DATA` (`UNCERTAIN`) when a city is unrated.
4. **Weather Advisory (`POST /api/v1/weather`):** Live **Open-Meteo** observations (`EXTERNAL`) evaluated against activity-specific `GO / CAUTION / NO-GO` rules and staleness checks (`CALCULATED`).
5. **Crack Observation (`POST /api/v1/crack`):** Magic-byte validated image upload -> OpenCV `grayscale -> CLAHE -> GaussianBlur -> Canny -> dilate -> findContours` pipeline with interactive before/after comparison slider in React (`OBSERVED`). *Photos cannot establish structural safety.*
6. **Safety Check (`POST /api/v1/safety`):** Magic-byte validated upload -> centralized Gemini Vision (`generate_structured`) -> `verify_ai_finding` downgrading unclear/ungrounded/numeric claims to `UNCERTAIN`, with severity filters in React. *Not a certified safety inspection.*
7. **Daily Site Assistant (`POST /api/v1/daily-assistant`):** Deterministic dependency & per-task resource-gap analysis (`CALCULATED`) connected to project tasks, with optional Gemini briefing and graceful `UNCERTAIN` fallback.
8. **Construction Chatbot (`POST /api/v1/chat`):** Centralized Gemini general assistant with sliding-window history trimming. *General information only — no RAG retrieval.*
9. **Interactive Gantt, Risk Ledger & Admin Console:** Drag/shift/resize timeline bars with deterministic dependency conflict checks (`/projects/{id}/tasks`), filterable Evidence Ledger with print/PDF export, and Admin rate/role editors (`audit_log`).

*(Archived Streamlit prototype remains preserved under `legacy/streamlit/` for reference.)*

---

## Setup & Run (Windows Conda `sitetwin`)

1. **Activate Conda environment (`Python 3.11.18`, `Node v26.13.1`):**
   ```powershell
   conda activate sitetwin
   ```
2. **Configure environment variables:**
   ```powershell
   Copy-Item .env.example .env
   ```
   Fill in `GEMINI_API_KEY` and (for production) a 32+ char `JWT_SECRET` and `CORS_ORIGINS`. Never commit `.env`.
3. **Optional — create an Admin user via CLI:**
   ```powershell
   python scripts/create_admin.py --email admin@sitetwin.local --name "Site Admin"
   ```
4. **Start FastAPI Backend (Terminal 1):**
   ```powershell
   python -m uvicorn backend.app.main:app --reload
   ```
5. **Start React Glassmorphism Frontend (Terminal 2):**
   ```powershell
   cd frontend
   npm run dev
   ```
   Open `http://localhost:5173`.

---

## Verification Status (Observed 2026-12-03)

- **Backend & Security/CI Suite (`python -m pytest -v`):** **62 passed in 8.41s** (0 failed, 0 warnings), covering unit, API, auth/lockout/rotation, cross-user project isolation (`403`), edge cases, and `test_guardrails.py` (enforcing zero blue/purple palette classes/hex and zero secret/rate-table literals).
  - *Note:* Automated `pytest` mocks Open-Meteo and Gemini calls for deterministic offline execution.
- **Frontend Component & TypeScript Build:**
  - `npx vitest run` -> **3 passed (3)** (`KpiCard.test.tsx`, `GlassPanel.test.tsx`, `LoginForm.test.tsx`).
  - `npm run build` (`tsc -b && vite build`) -> **0 TypeScript errors, built in 799ms**.
- **Endpoint Latency Benchmark (`2026-12-02` baseline):** `2.27 ms` – `18.62 ms` median across 5 runs per endpoint in [performance.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/testing/performance.md).

---

## Explicit Limitations & Post-Deadline Roadmap

- **Not Certified Engineering/Appraisal Software:** All outputs carry explicit non-certified disclaimers; seeded rates are `DEMO DATA`.
- **No Custom ML Training, RAG, Email Delivery, or Live Camera Streams:** Unconfigured OAuth and email reset return honest disabled/not-configured states.
- **Pending Browser Checks:** Automated Playwright E2E and `axe` CLI runs were not executed; manual browser walkthrough + screenshots are completed prior to submission.
- **Roadmap (Tier 3):** Quantitative SDNET2018/CRACK500 evaluation harness (`evaluation/`), `technical-report.md`, optional local RAG retrieval, and optional `three.js` 3D panel.

---

## Documentation Index
- Specs & ADRs: [instructions.md](file:///c:/Users/padhi/Desktop/SiteTwin/instructions.md) · [agent.md](file:///c:/Users/padhi/Desktop/SiteTwin/agent.md) · [ADR-001 Frontend & Auth](file:///c:/Users/padhi/Desktop/SiteTwin/docs/decisions/001-frontend-and-auth-architecture.md) · [ADR-002 Stdlib Crypto](file:///c:/Users/padhi/Desktop/SiteTwin/docs/decisions/002-auth-crypto-stdlib.md)
- Audits & Testing: [hardcoding-audit.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/testing/hardcoding-audit.md) · [test-report.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/phase-6/test-report.md) · [performance.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/testing/performance.md)
- SmartBridge Evidence: [activity-traceability-matrix.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/smartbridge/activity-traceability-matrix.md) · [assessment-evidence-matrix.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/smartbridge/assessment-evidence-matrix.md) · [skillwallet-kanban-map.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/smartbridge/skillwallet-kanban-map.md) · [submission-checklist.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/smartbridge/submission-checklist.md)
