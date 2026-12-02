# Phase 2 — Requirement Analysis (SiteTwin)

## 1. Functional Requirements (FR)
- **FR-1 Construction Planner:** Accept `area_sqft`, `floors`, `quality_tier`, `building_type`; compute built-up area, cement, steel, sand, aggregate, and preliminary INR cost from `config/assumptions.yaml`; tag `CALCULATED` with non-structural disclaimer.
- **FR-2 Property Valuation:** Lookup `location` case-insensitively in SQLite `valuation_rates`; apply age depreciation cap and +/-10% band from YAML; tag `DEMO DATA` when seeded; return `INSUFFICIENT_DATA` (`UNCERTAIN`) when missing.
- **FR-3 Weather Advisory:** Query Open-Meteo geocoding + current forecast (`timezone=GMT`); compute observation age in minutes; evaluate activity-specific `GO / CAUTION / NO-GO` rules (`concrete_pour`, `crane_lift`, `exterior_painting`).
- **FR-4 Crack Observation:** Validate image by magic bytes and byte size; run OpenCV grayscale -> CLAHE -> Gaussian blur -> Canny -> dilate -> contour area filter; emit overlay PNG + `OBSERVED` region coordinates + structural engineer referral warning.
- **FR-5 Safety Check:** Validate photo; invoke centralized Gemini Vision (`generate_structured`) with strict Pydantic JSON schema; pass claims through `verify_ai_finding` to downgrade ungrounded or unclear observations to `UNCERTAIN`.
- **FR-6 Daily Site Assistant:** Run deterministic dependency and per-task resource-gap analysis (`CALCULATED`); optionally generate grounded Gemini summary (`AI_PREDICTED`) without altering input numbers, degrading gracefully if AI is unavailable.
- **FR-7 Construction Chatbot:** Trim conversation history to configured window (`max_chat_history_turns`); invoke centralized Gemini text service; label responses general information only (no RAG claims).
- **FR-8 Evidence Ledger:** Persist and query `Finding` records across all modules via `GET /api/v1/ledger`.

## 2. Non-Functional Requirements (NFR)
- **NFR-1 Provenance:** Every finding carries `OBSERVED | AI_PREDICTED | CALCULATED | EXTERNAL | UNCERTAIN`, `Evidence`, `Assumption` version, and `WarningItem`s.
- **NFR-2 Input & Upload Safety:** Reject negative/NaN/inf numbers (`422`), empty uploads (`400`), oversized files (`413`), spoofed file extensions (`400`), and corrupt bytes (`400`).
- **NFR-3 Resilience:** Upstream timeouts (`504`), bad provider JSON after bounded retry (`502`), and missing API keys (`503` or `UNCERTAIN` fallback) never expose raw stack traces or secrets.
- **NFR-4 Externalized Config:** Zero hardcoded business thresholds, rates, or model IDs in service code.

## 3. User Stories & Acceptance Criteria

| ID | User Story | Acceptance Criteria |
|---|---|---|
| US-1 | As an estimator, I want preliminary material counts from area and floors so I can budget fast. | Invalid dimensions return `422`; valid inputs return `CALCULATED` Finding + YAML assumptions + non-structural disclaimer. |
| US-2 | As an owner, I want a valuation range only when verified city data exists. | Seeded cities return `ESTIMATED` + `DEMO DATA` flag; unknown cities return `INSUFFICIENT_DATA` with `mid_value=None`. |
| US-3 | As a site engineer, I want an activity-specific weather GO/NO-GO decision. | Live Open-Meteo observation tagged `EXTERNAL`; stale (>60m) or borderline wind triggers `CAUTION`; high wind/rain triggers `NO-GO`. |
| US-4 | As a site engineer, I want crack photo edges highlighted clearly. | Fake `.png` text rejected (`400`); valid image returns bounding boxes + overlay + mandatory engineer-inspection warning. |
| US-5 | As a safety reviewer, I want AI photo checks that flag uncertainty. | Unclear images or empty `evidence_region` claims are downgraded to `UNCERTAIN` by `verifier.py`. |
| US-6 | As a coordinator, I want blocked tasks & resource gaps identified even if AI is offline. | Deterministic gaps always return `200` (`CALCULATED`); missing API key degrades summary cleanly to `UNCERTAIN`. |
| US-7 | As a user, I want general construction Q&A with bounded history. | History trims to `max_turns * 2`; disclaimer explicitly notes no RAG document retrieval. |

## 4. Constraints, Assumptions & Limitations
- **Constraints:** Solo build; 2-day sprint (Dec 2–3, 2026); Windows Application Control requires `sitetwin` Conda Python 3.11 runtime.
- **Limitations:** No structural engineering certification, no legal property appraisal, no custom ML training, and no RAG document store in this release.
