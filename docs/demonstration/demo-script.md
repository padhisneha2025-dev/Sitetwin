# Phase 6 — Project Demonstration Script & Checklist (5–7 Minutes)

## 1. Pre-Demo Checklist
- [ ] `.env` contains `GEMINI_API_KEY` (and `.env` is NOT tracked by `git status`).
- [ ] Optional admin account created via `python scripts/create_admin.py --email admin@sitetwin.local --name "Site Admin"`.
- [ ] Terminal 1 running: `conda activate sitetwin` -> `python -m uvicorn backend.app.main:app --reload`
- [ ] Terminal 2 running: `conda activate sitetwin` -> `cd frontend; npm run dev`
- [ ] Sample test photos ready (1 clear site/crack photo, 1 blurry or renamed `.txt`->`.png` file for edge-case validation).

## 2. Rehearsed 6-Minute Walkthrough Script
1. **0:00 – 0:50 | Split-Screen Login, Security & Glassmorphism:**
   - Open `http://localhost:5173`. Show the warm-graphite & safety-amber dusk design system (zero blue/purple), honest disabled Google button, and `"Forgot password?"` (`not_configured`).
   - Register/Sign In -> demonstrate session persistence across browser refresh (`F5` via `httpOnly` cookie).
2. **0:50 – 1:40 | Empty-State Dashboard, Project Switcher & `Ctrl+K`:**
   - Create a new project (`"Skyline Block"`, `"Pune"`). Show honest empty KPI cards (`No findings yet...` — zero fake percentages), theme toggle, and **Reduce transparency** toggle.
3. **1:40 – 2:40 | De-Hardcoded Deterministic Engines (Planner & Valuation):**
   - Run **Planner** (options served from `/api/v1/meta/options` + `assumptions.yaml`) -> `CALCULATED` badge + non-structural disclaimer.
   - Run **Valuation** (`Pune` -> `ESTIMATED` + `DEMO DATA`, then `Atlantis` -> honest `INSUFFICIENT_DATA`).
4. **2:40 – 3:40 | Live Weather Advisory & Interactive Gantt:**
   - Run **Weather** (`Pune`, `concrete_pour`) -> live Open-Meteo `EXTERNAL` observation + deterministic `CALCULATED` verdict.
   - Open **Gantt Schedule**: create 2 dependent tasks, drag/shift bar to trigger live deterministic conflict warning, then shift past dependency end to resolve it.
5. **3:40 – 5:00 | Vision Workspaces (Crack Slider & Safety Claim Verifier):**
   - Upload a surface photo in **Crack CV** -> drag **Before/After slider** comparing original vs OpenCV CLAHE/Canny overlay (`OBSERVED`).
   - Upload a site photo in **Safety AI** -> show severity filters, cited `evidence_region`, and explain how `verifier.py` downgrades unclear/ungrounded claims to `UNCERTAIN`.
6. **5:00 – 6:00 | Daily Ops, Chatbot, Risk Ledger & Tests:**
   - Run **Daily Ops** (loaded from stored project tasks), ask one question in **Chatbot** (`no RAG` notice), open **Risk Ledger** (`Print / Export PDF`), and show terminal `62 passed` + `vitest 3 passed`.

## 3. Network / API Outage Fallback Plan
- **If Gemini quota/network fails live:** Show deterministic modules (Planner, Valuation, Crack OpenCV, Gantt, Daily Ops gaps) still working and demonstrate **graceful degradation** (`UNCERTAIN` fallback in Daily Ops & Chatbot) + mocked test suite (`python -m pytest -v`).
- **If Open-Meteo is unreachable:** Show structured `502`/`504` `ErrorResponse` handling and `tests/api/test_weather_api.py`.
