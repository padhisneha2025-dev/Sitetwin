# Phase 3 — Project Design (SiteTwin v2.0)

## 1. System Architecture
```mermaid
flowchart LR
    UI["React 19 + Vite + TypeScript UI (frontend/src)"] -->|HTTPS JSON / Multipart + JWT + Refresh Cookie| API["FastAPI App (auth_routes, workspace_routes, routes)"]
    API --> Auth["Auth & RBAC (scrypt + HS256 JWT + project isolation)"]
    API --> Svc["Domain Services (Planner, Valuation, Rate CSV, Location, Weather, Crack, Safety, Daily, Chat)"]
    Svc --> Rules["Deterministic Rules & Claim Verifier"]
    Svc --> Config["config/assumptions.yaml + .env Settings"]
    Svc --> DB["SQLite WAL DB (9 tables: users, projects, tasks, rates, locations, findings)"]
    Svc --> AI["Central AI Service (ai_service.py -> Gemini)"]
    Svc --> WeatherAPI["Open-Meteo Weather & Geocoding APIs"]
```

## 2. Data-Flow & Provenance Model
Every service emits typed `Finding` records (`backend/app/schemas/common.py`) tagged with one of five epistemic classes:
- `OBSERVED`: OpenCV contour metrics measured from uploaded pixels.
- `CALCULATED`: Deterministic material math, SQLite rate formulas, weather thresholds, task dependency checks.
- `EXTERNAL`: Live Open-Meteo meteorological readings with retrieval timestamps.
- `AI_PREDICTED`: Gemini Vision / Text responses backed by cited evidence and schema validation.
- `UNCERTAIN`: Downgraded AI claims lacking evidence, unclear images, missing rates, user-supplied rates, or AI fallbacks.

## 3. Sequence Diagram (Safety Check + Claim Verifier)
```mermaid
sequenceDiagram
    participant U as User (React Safety Check)
    participant A as FastAPI /api/v1/safety
    participant I as image_utils
    participant G as ai_service (Gemini)
    participant V as Claim Verifier
    participant L as SQLite Ledger
    U->>A: POST Multipart PNG/JPEG (+ Bearer JWT)
    A->>I: Check magic bytes, size <= 5MB, cv2.imdecode
    I-->>A: mime + BGR array (or 400/413 AppError)
    A->>G: generate_structured(SAFETY_PROMPT, SafetyAIOutput)
    G-->>A: Schema-validated JSON (1 retry on bad JSON)
    A->>V: build_safety_findings + verify_ai_finding
    V-->>A: Downgrade unclear/ungrounded/numeric claims to UNCERTAIN
    A->>L: save_finding(user_id, project_id)
    A-->>U: SafetyResponse JSON + Disclaimers
```

## 4. Entity-Relationship Diagram (SQLite WAL `data/sitetwin.db`)
```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    USERS ||--o{ PROJECT_MEMBERS : joins
    PROJECTS ||--o{ PROJECT_MEMBERS : has
    PROJECTS ||--o{ PROJECT_TASKS : schedules
    USERS ||--o{ REFRESH_TOKENS : holds
    USERS ||--o{ AUDIT_LOG : records
    PROJECTS ||--o{ FINDINGS : logs

    USERS {
        TEXT id PK
        TEXT email UK
        TEXT password_hash
        TEXT full_name
        TEXT role
        INTEGER is_active
        INTEGER failed_attempts
        TEXT locked_until
    }
    PROJECTS {
        TEXT id PK
        TEXT name
        TEXT location
        TEXT stage
        TEXT owner_id FK
        TEXT created_at
    }
    PROJECT_MEMBERS {
        TEXT project_id PK
        TEXT user_id PK
        TEXT member_role
        TEXT added_at
    }
    PROJECT_TASKS {
        TEXT id PK
        TEXT project_id FK
        TEXT user_id FK
        TEXT name
        INTEGER start_day
        INTEGER duration_days
        INTEGER percent_complete
        TEXT depends_on_json
        TEXT required_resources_json
    }
    REFRESH_TOKENS {
        TEXT id PK
        TEXT user_id FK
        TEXT token_hash UK
        TEXT expires_at
        TEXT revoked_at
    }
    AUDIT_LOG {
        TEXT id PK
        TEXT actor_user_id
        TEXT action
        TEXT target
        TEXT detail
        TEXT created_at
    }
    VALUATION_RATES {
        TEXT location PK
        REAL rate_per_sqft
        TEXT currency
        TEXT source
        TEXT effective_date
        INTEGER is_demo
    }
    LOCATIONS {
        TEXT id PK
        TEXT name
        TEXT district
        TEXT state
        TEXT country
        TEXT hierarchy_path
        TEXT aliases_json
        REAL latitude
        REAL longitude
        TEXT provider
    }
    FINDINGS {
        TEXT id PK
        TEXT module
        TEXT claim
        TEXT provenance
        TEXT payload_json
        TEXT user_id
        TEXT project_id
        TEXT created_at
    }
```

## 5. REST API Specification (`backend/app/api/`)
| Method | Path | Auth | Request / Body | Response / Error Codes |
|---|---|---|---|---|
| `GET` | `/health` | Public | — | `200 {status, service, version, timestamp}` |
| `POST` | `/api/v1/auth/register` | Public | `RegisterRequest` | `201 UserPublic` / `409`, `422` |
| `POST` | `/api/v1/auth/login` | Public | `LoginRequest` | `200 TokenResponse` + cookie / `401`, `429` |
| `POST` | `/api/v1/auth/refresh` | Cookie | `sitetwin_refresh` | `200 TokenResponse` / `401` |
| `POST` | `/api/v1/auth/logout` | Cookie | `sitetwin_refresh` | `200 {status}` |
| `GET` | `/api/v1/meta/options` | JWT | — | `200 MetaOptions` |
| `GET/POST` | `/api/v1/projects` | JWT | `ProjectCreateRequest` | `list[ProjectOut]` / `201 ProjectOut` / `422` |
| `GET` | `/api/v1/projects/{id}/summary` | Member | — | `200 ProjectSummaryOut` / `403` |
| `GET/POST/PATCH/DEL` | `/api/v1/projects/{id}/tasks` | Member | `ProjectTaskCreate/Update` | `list[ProjectTaskOut]` / `201`, `404` |
| `GET` | `/api/v1/locations/search` | JWT | `?q=` (`>=2` chars) | `200 list[LocationOption]` |
| `POST` | `/api/v1/planner` | Role | `PlannerRequest` | `200 PlannerResponse` / `422` |
| `POST` | `/api/v1/valuation` | Role | `ValuationRequest` | `200 ValuationResponse` / `422` |
| `POST` | `/api/v1/weather` | Role | `WeatherRequest` | `200 WeatherResponse` / `404`, `502`, `504` |
| `POST` | `/api/v1/crack` | Role | Multipart `file` | `200 CrackResponse` / `400`, `413` |
| `POST` | `/api/v1/safety` | Role | Multipart `file` | `200 SafetyResponse` / `400`, `413`, `502`, `503` |
| `POST` | `/api/v1/daily-assistant` | Role | `DailyAssistantRequest` | `200 DailyAssistantResponse` / `422` |
| `POST` | `/api/v1/chat` | Role | `ChatRequest` | `200 ChatResponse` / `422` |
| `GET` | `/api/v1/ledger` | JWT | `?project_id=&module=` | `200 list[Finding]` |
| `GET/PUT/POST` | `/api/v1/admin/rates(/import)` | Admin | JSON or `.csv` upload | `200` / `403`, `422` |

## 6. UI & Technology Justification
- **React 19 + Vite + TypeScript + Tailwind CSS (`frontend/src/`):** Delivers dusk graphite glassmorphism, mobile drawer navigation, accessible location combobox, before/after Crack slider, drag-and-resize Schedule (Gantt), configurable Daily resource table, Print/PDF Risk Register, and shared `en-IN` formatting.
- **FastAPI + Pydantic v2 + SQLite WAL:** Strict schema contracts, auto-generated `/docs` OpenAPI spec, fast concurrency via `PRAGMA journal_mode = WAL`, and stdlib `scrypt` + HS256 JWT crypto (`ADR-002`).
