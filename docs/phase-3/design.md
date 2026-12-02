# Phase 3 — Project Design (SiteTwin)

## 1. System Architecture
```mermaid
flowchart LR
    UI["Streamlit Frontend (frontend/app.py + views)"] -->|HTTP JSON / Multipart| API["FastAPI Router (/api/v1/*)"]
    API --> Svc["Domain Services (Planner, Valuation, Weather, Crack, Safety, Daily, Chat)"]
    Svc --> Rules["Deterministic Rules & Claim Verifier"]
    Svc --> Config["YAML Assumptions (config/assumptions.yaml) + .env Settings"]
    Svc --> DB["SQLite (valuation_rates + findings Evidence Ledger)"]
    Svc --> AI["Central AI Service (ai_service.py -> Gemini)"]
    Svc --> WeatherAPI["Open-Meteo REST API"]
```

## 2. Data-Flow & Provenance Model
Every service emits typed `Finding` objects (`backend/app/schemas/common.py`) tagged with one of five epistemic classes:
- `OBSERVED`: OpenCV contour metrics measured from uploaded pixels.
- `CALCULATED`: Deterministic math, SQLite rate formulas, weather threshold verdicts, task dependency checks.
- `EXTERNAL`: Live Open-Meteo meteorological readings with retrieval timestamps.
- `AI_PREDICTED`: Gemini Vision / Text responses backed by cited evidence and schema validation.
- `UNCERTAIN`: Downgraded AI claims lacking evidence, unclear images, missing valuation rates, or AI fallbacks.

## 3. Sequence Diagram (Safety Check + Claim Verifier)
```mermaid
sequenceDiagram
    participant U as User (Streamlit)
    participant A as FastAPI /api/v1/safety
    participant I as image_utils
    participant G as ai_service (Gemini)
    participant V as Claim Verifier
    participant L as SQLite Ledger
    U->>A: Upload PNG/JPEG
    A->>I: Check magic bytes, size <= 5MB, cv2.imdecode
    I-->>A: mime + BGR array (or 400/413 AppError)
    A->>G: generate_structured(SAFETY_PROMPT, SafetyAIOutput)
    G-->>A: Schema-validated JSON (1 retry on bad JSON)
    A->>V: build_safety_findings + verify_ai_finding
    V-->>A: Downgrade unclear/ungrounded/numeric claims to UNCERTAIN
    A->>L: save_finding(...)
    A-->>U: SafetyResponse JSON + Disclaimers
```

## 4. Entity-Relationship Diagram (SQLite `data/sitetwin.db`)
```mermaid
erDiagram
    VALUATION_RATES {
        TEXT location PK
        REAL rate_per_sqft
        TEXT currency
        TEXT source
        TEXT effective_date
        INTEGER is_demo
    }
    FINDINGS {
        TEXT id PK
        TEXT module
        TEXT claim
        TEXT provenance
        TEXT payload_json
        TEXT created_at
    }
```

## 5. REST API Specification (`backend/app/api/routes.py`)
| Method | Path | Request | Response | Error Codes |
|---|---|---|---|---|
| `GET` | `/health` | — | `{status, service, version, timestamp}` | — |
| `POST` | `/api/v1/planner` | `PlannerRequest` JSON | `PlannerResponse` | `422` |
| `POST` | `/api/v1/valuation` | `ValuationRequest` JSON | `ValuationResponse` (`ESTIMATED` / `INSUFFICIENT_DATA`) | `422` |
| `POST` | `/api/v1/weather` | `WeatherRequest` JSON | `WeatherResponse` | `404`, `422`, `502`, `504` |
| `POST` | `/api/v1/crack` | Multipart `file` | `CrackResponse` (regions + base64 PNG) | `400`, `413` |
| `POST` | `/api/v1/safety` | Multipart `file` | `SafetyResponse` | `400`, `413`, `502`, `503` |
| `POST` | `/api/v1/daily-assistant` | `DailyAssistantRequest` JSON | `DailyAssistantResponse` | `422` |
| `POST` | `/api/v1/chat` | `ChatRequest` JSON | `ChatResponse` | `422` |
| `GET` | `/api/v1/ledger` | `?module=&limit=` | `list[Finding]` | `422` |

## 6. UI Design & Technology Justification
- **Streamlit (`frontend/views/`):** Task-fitted layouts (metrics grid for Planner/Valuation, GO/CAUTION/NO-GO banner for Weather, side-by-side images for Crack, chat stream for Chatbot, expandable Evidence & Assumptions on every screen).
- **FastAPI + Pydantic v2:** Strict contract enforcement, auto-generated `/docs` OpenAPI spec, fast in-process `TestClient`.
- **SQLite (`sqlite3`):** Zero-server ACID persistence built into Python stdlib.
- **Open-Meteo:** Free, real-time, unauthenticated meteorological API with GMT timestamps.
- **OpenCV (`opencv-python-headless`):** Deterministic, explainable CLAHE + Canny + contour pipeline without server GUI bloat.
