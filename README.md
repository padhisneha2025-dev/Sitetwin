![SiteTwin Logo](frontend/public/brand/sitetwin-wordmark.svg)

# SiteTwin — Evidence-Grounded Construction Intelligence & Risk Operations Platform

**SiteTwin** is a full-stack construction-operations platform built with **FastAPI**, **Pydantic v2**, **SQLite (WAL mode)**, **OpenCV**, **Google Gemini**, and a **"Site control room at dusk"** **React + Vite + TypeScript + Tailwind CSS** glassmorphism frontend (`frontend/`).

Its core architecture enforces **AI for interpretation, deterministic code for calculation** — every tool writes typed `Finding` records with mandatory `Provenance` (`OBSERVED | AI_PREDICTED | CALCULATED | EXTERNAL | UNCERTAIN`), guarded by deterministic **Claim Verification** and isolated per authenticated user and project.

---

## Implemented Modules & Platform Capabilities

1. **Authentication, RBAC & Project Isolation (`/api/v1/auth/*`, `/api/v1/projects/*`):**
   - Salted `hashlib.scrypt` password hashing ([ADR-002](docs/decisions/002-auth-crypto-stdlib.md)), short-lived HS256 JWT access tokens in memory, and rotated `httpOnly` `SameSite=lax` refresh cookies with single-flight refresh lock.
   - Login rate-limiting & lockout (`429`), `require_role("admin" | "site_manager" | "viewer")`, strict project ownership (`403` cross-user isolation), and input punctuation validation (`ProjectCreateRequest`).
   - CLI admin bootstrap (`scripts/create_admin.py`) — zero default admin passwords in source.
2. **Construction Planner (`POST /api/v1/planner`):** Config-driven material & baseline cost estimation (`CALCULATED`) loaded dynamically from `config/assumptions.yaml` via `/api/v1/meta/options`, formatted uniformly with configurable Indian (`en-IN`) digit grouping (`frontend/src/utils/format.ts`). *Preliminary estimate only — not a structural design.*
3. **Property Valuation & Location Hierarchy (`POST /api/v1/valuation`, `/api/v1/locations/search`, `/api/v1/admin/rates/import`):**
   - Hierarchical `locations` SQLite table + aliases + Open-Meteo Geocoding cache with bounded timeout/retry ([ADR-003](docs/decisions/003-location-geocoding-provider.md)).
   - Seeded city baselines explicitly marked `DEMO DATA`; unrated cities return `INSUFFICIENT_DATA` (`UNCERTAIN`) with an optional cited user-supplied custom rate (`user_supplied`), explicit `Assumption` breakdown, and admin CSV import (`scripts/import_rates_csv.py`).
4. **Weather Advisory (`POST /api/v1/weather`):** Live **Open-Meteo** observations (`EXTERNAL`) evaluated against activity-specific `GO / CAUTION / NO-GO` rules and staleness checks (`CALCULATED`).
5. **Crack Observation (`POST /api/v1/crack`):** Magic-byte validated image upload -> OpenCV `grayscale -> CLAHE -> GaussianBlur -> Canny -> dilate -> findContours` pipeline with interactive before/after comparison slider (`OBSERVED`). *Photos cannot establish structural safety.*
6. **Safety Check (`POST /api/v1/safety`):** Magic-byte validated upload -> centralized Gemini Vision (`generate_structured`) -> `verify_ai_finding` downgrading unclear/ungrounded/numeric claims to `UNCERTAIN`, with severity filters. *Not a certified safety inspection.*
7. **Daily Site Assistant (`POST /api/v1/daily-assistant`):** Single-source task editor supporting both **Schedule (Gantt)** UUID tasks and manual daily tasks, configurable per-project resource pools, duplicate/unknown/circular dependency graph checks, readable resource shortages, and optional Gemini briefing (`false` default for instant clicks).
8. **Construction Chatbot (`POST /api/v1/chat`):** Centralized Gemini general assistant with sliding-window history trimming, permanent non-project disclaimer header, subtle `"AI"` tag, and `UNCERTAIN` fallback notice when upstream is unavailable.
9. **Dashboard, Interactive Gantt, Risk Register & Settings:** Project KPI cards, Risk Summary, Recent Activity feed, interactive Notification Bell alert popover, draggable/scrollable Schedule (Gantt), exportable Print/PDF Risk Register, and Admin Rate CSV & Role Manager.

---

## Setup & Verification (Windows Conda `sitetwin`)

1. **Activate Conda environment (`Python 3.11.18`, `Node 22+`):**
   ```powershell
   conda activate sitetwin
   ```
2. **Configure environment variables:**
   ```powershell
   Copy-Item .env.example .env
   ```
   Fill in `GEMINI_API_KEY` (and for production, 32+ char `JWT_SECRET` and `CORS_ORIGINS`). Never commit `.env`.
3. **Start FastAPI Backend (Terminal 1):**
   ```powershell
   python -m uvicorn backend.app.main:app --reload
   ```
4. **Start React Frontend (Terminal 2):**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.
5. **Run Tests & Quality Checks:**
   ```powershell
   python -m pytest -v
   cd frontend
   npm run lint
   npx vitest run
   npm run build
   cd ..
   ```
   *(See [docs/deployment.md](docs/deployment.md) for LAN phone checks, cloud deployment, and clean submission ZIP generation via `python scripts/build_submission_zip.py`.)*

---

## License & Attribution
- Released under the [MIT License](LICENSE).
- Weather & Geocoding data attribution and seeded `DEMO DATA` disclosures are documented in [docs/data-sources.md](docs/data-sources.md) and [ADR-003](docs/decisions/003-location-geocoding-provider.md).

## Documentation Index
- Specs & Architecture: [instructions.md](instructions.md) · [agent.md](agent.md) · [Phase 3 Design](docs/phase-3/design.md) · [Branding Guide](docs/branding.md) · [Deployment Guide](docs/deployment.md)
- ADRs: [001 Frontend & Auth](docs/decisions/001-frontend-and-auth-architecture.md) · [002 Stdlib Crypto](docs/decisions/002-auth-crypto-stdlib.md) · [003 Location Geocoding](docs/decisions/003-location-geocoding-provider.md)
- Testing & Audit: [Implementation Audit](docs/SMARTBRIDGE_IMPLEMENTATION_AUDIT.md) · [Smoke Matrix](docs/testing/smoke-test-matrix.md) · [Hardcoding Audit](docs/testing/hardcoding-audit.md) · [Performance](docs/testing/performance.md) · [Test Report](docs/phase-6/test-report.md)
- SmartBridge Evidence: [Traceability Matrix](docs/smartbridge/activity-traceability-matrix.md) · [Assessment Matrix](docs/smartbridge/assessment-evidence-matrix.md) · [Kanban Map](docs/smartbridge/skillwallet-kanban-map.md) · [Demo Script](docs/demonstration/demo-script.md) · [Submission Checklist](docs/smartbridge/submission-checklist.md)
