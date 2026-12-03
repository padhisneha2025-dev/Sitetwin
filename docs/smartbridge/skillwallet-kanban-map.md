# SkillWallet Kanban Map (18 Cards)

> **Rule:** A card moves to `Completed` only after its acceptance criteria and tests/artifacts are directly verified.

| # | Kanban Card | Mapped Evidence / File(s) | Current Status |
|---|---|---|---|
| 1 | Pre-requisites: Environment & Repo Setup | `git init`, `sitetwin` Conda (`Python 3.11.18`), `.gitignore`, `.env.example` | Completed |
| 2 | Project Workflow / Scope Lock | `docs/00-scope-lock.md`, `instructions.md`, `agent.md` | Completed |
| 3 | Activity 1.1 — Functional Requirements | `docs/phase-2/requirements.md`, `docs/smartbridge/activities/activity-1.1.md` | Completed |
| 4 | Activity 1.2 — `requirements.txt` & Environment | `requirements.txt`, `ALL 12 IMPORTS OK` verified in `sitetwin`, `activity-1.2.md` | Completed |
| 5 | Activity 2.1 — Safety Image Analysis | `safety_service.py`, `tests/unit/test_safety.py`, `safety_view.py`, `activity-2.1.md` | Completed |
| 6 | Activity 2.2 — Crack Detection Logic | `crack_service.py`, `tests/unit/test_crack.py`, `test_crack_api.py`, `activity-2.2.md` | Completed |
| 7 | Activity 3.1 — Construction Planning Logic | `planner_service.py`, `tests/unit/test_planner.py`, `test_planner_api.py`, `activity-3.1.md` | Completed |
| 8 | Activity 3.2 — Valuation Engine | `valuation_service.py`, `data/rates_seed.json`, `tests/unit/test_valuation.py`, `activity-3.2.md` | Completed |
| 9 | Activity 4.1 — Multimodal AI Integration | `ai_service.py`, `tests/unit/test_ai_service.py`, `activity-4.1.md` | Completed |
| 10 | Activity 4.2 — Structured Output & Data Contracts | `schemas/common.py`, `verifier.py`, `ledger.py`, `activity-4.2.md` | Completed |
| 11 | Activity 4.3 — Context-Aware Reasoning | `assumptions.yaml`, `weather_rules.py`, feature prompts, `activity-4.3.md` | Completed |
| 12 | Activity 5.1 — Construction Chatbot | `chat_service.py`, `tests/unit/test_chat.py`, `chat_view.py`, `activity-5.1.md` | Completed |
| 13 | Activity 5.2 — Daily Site Assistant | `daily_service.py`, `tests/unit/test_daily.py`, `daily_view.py`, `activity-5.2.md` | Completed |
| 14 | Activity 5.3 — Weather Advisory | `weather_service.py`, `weather_rules.py`, `test_weather_api.py`, `activity-5.3.md` | Completed |
| 15 | Activity 6.1 — Integration & E2E Testing | `tests/api/*.py` (62/62 pytest + 3/3 Vitest passing), `activity-6.1.md` | Completed |
| 16 | Activity 6.2 — Validation & Edge-Case Testing | `tests/edge/test_edge_cases.py`, `test_guardrails.py`, `activity-6.2.md` | Completed |
| 17 | Activity 6.3 — Deployment Readiness & Docs | `README.md`, `hardcoding-audit.md`, `performance.md`, `demo-script.md`, `activity-6.3.md` | Completed |
| 18 | Final Portal & Drive Submission | Code ZIP, PDF/Doc documentation link, Demo video link (logged-out verified) | To Do (Final Upload & Recording) |
