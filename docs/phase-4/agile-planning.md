# Phase 4 — Agile Project Planning (SiteTwin)

## 1. Sprint Structure (Compressed 2-Day Sprint: Dec 2 – Dec 3, 2026)
- **Sprint 0 (Scope Lock & Env):** Workspace audit, `.venv`/Conda resolution (`sitetwin` Python 3.11.18), Git initialization, `/health` walking skeleton.
- **Sprint 1 (Core Evidence Spine):** YAML config loader, `common.py` contracts, SQLite Evidence Ledger, `AppError` handler, Claim Verifier, centralized `ai_service.py`.
- **Sprint 2 (Deterministic & External Modules):** Construction Planner, Property Valuation (`DEMO DATA` + `INSUFFICIENT_DATA`), Weather Advisory (Open-Meteo + GO/CAUTION/NO-GO).
- **Sprint 3 (Vision, AI Operations & QA):** Crack Observation (OpenCV), Safety Check (Gemini Vision), Daily Site Assistant, Construction Chatbot, edge-case suite, performance benchmarking, SmartBridge docs & demo.

## 2. Product Backlog
1. `[M1]` Project skeleton, Git hygiene, `/health` API + Streamlit check
2. `[M2]` Externalized YAML config & `.env` settings
3. `[M2]` `Finding`, `Provenance`, `ErrorResponse` contracts & SQLite Ledger
4. `[M2]` Deterministic Claim Verifier & Central Gemini AI Service
5. `[M3]` Construction Planner vertical slice
6. `[M3]` Property Valuation vertical slice (`INSUFFICIENT_DATA` safe fallback)
7. `[M4]` Weather Advisory vertical slice (Open-Meteo + boundary tests)
8. `[M5]` Shared magic-byte image validator & Crack Observation (OpenCV)
9. `[M5]` Safety Check vertical slice (Gemini Vision + Claim Verifier)
10. `[M6]` Daily Site Assistant vertical slice (Kanban 5.2)
11. `[M6]` Construction Chatbot vertical slice (Kanban 5.1)
12. `[M7]` Edge-case suite + endpoint latency benchmark
13. `[M8]` SmartBridge Phase 1–6 docs, 15 activity sheets, README, Demo recording

## 3. Kanban Workflow (7 Statuses)
`Pre-requisites` -> `Backlog` -> `To Do` -> `In Progress` -> `Testing / Review` -> `Documentation` -> `Completed`

## 4. Definition of Done (DoD)
A backlog item is **Completed** only when:
1. Pydantic request/response schemas and `Finding` provenance are enforced.
2. No hardcoded secrets, prices, or thresholds exist in code.
3. Unit + API + relevant edge-case tests pass in `pytest`.
4. Streamlit UI renders loading, error, and disclaimer states cleanly.
5. Sneha can explain the implementation and answer ownership checks.

## 5. Honest Progress & Risk Log
- **Environment Pivot (Dec 2, 10:24 IST):** Windows Application Control blocked `.venv` Python 3.15 native `.pyd` DLLs; resolved cleanly by switching to `sitetwin` Conda (`Python 3.11.18`).
- **Scope Re-plan (Dec 2, 10:06 IST):** Activities 5.1 & 5.2 confirmed mandatory on SkillWallet Kanban -> promoted into sprint as lean slices; Tier 3 (Risk Register, SDNET2018/CRACK500 Evaluation Harness, RAG) documented honestly as Post-Deadline Roadmap.
- **Default-Arg Bug Caught by TDD (Dec 2, 16:12 IST):** `http_get=httpx.get` bound at import time caused `monkeypatch` miss; fixed with `http_get=None` + call-time lookup.
