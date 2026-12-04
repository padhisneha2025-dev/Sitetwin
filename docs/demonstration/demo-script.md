# Phase 6 — Project Demonstration Script & Checklist (5–7 Minutes)

## 1. Pre-Demo Checklist
- [ ] `.env` contains real `GEMINI_API_KEY` (and `.env` is NOT tracked by `git status`).
- [ ] Optional admin user created: `python scripts/create_admin.py --email admin@sitetwin.local --name "Site Admin"`.
- [ ] Terminal 1 running: `conda activate sitetwin` -> `python -m uvicorn backend.app.main:app --reload`
- [ ] Terminal 2 running: `conda activate sitetwin` -> `cd frontend; npm run dev`
- [ ] Test files ready: 1 clear wall/site photo (PNG/JPEG), 1 renamed `.txt` -> `.png` file for upload edge validation, and optional `.csv` for Admin Rate Import.

## 2. Rehearsed 6-Minute Walkthrough Script
1. **0:00 – 0:50 | Branded Split-Screen Login & Session Security:**
   - Open `http://localhost:5173`. Point out the warm-graphite & safety-amber dusk theme (`sitetwin-mark.svg` favicon & logo, zero blue/purple), honest disabled Google button, and Sign In / Register.
   - Sign in -> show session persistence across refresh (`F5` via `httpOnly` cookie).
2. **0:50 – 1:40 | Dashboard Overview, Risk Summary & Bell Alerts:**
   - Show empty project honest hints -> switch to active project (`Ctrl+K` quick switcher) -> show **Risk Summary**, **Recent Activity**, **Latest Estimates & Weather Advisory**, and click the **Bell Alert** icon to show live conflict/uncertain items.
3. **1:40 – 2:50 | Construction Planner & Property Valuation:**
   - Run **Construction Planner** -> show uniform Indian digit grouping (`21,00,000 INR`), structured Evidence & Assumptions cards (zero raw JSON dumps).
   - Run **Property Valuation**: search `"Brahmapur"` -> select `"Berhampur, Ganjam, Odisha, India"` (`No rate data`, dropdown closes cleanly!) -> show `INSUFFICIENT_DATA` + empty custom-rate box -> supply a rate & source -> show `UNCERTAIN` + `user_supplied` + populated `Assumptions`.
4. **2:50 – 3:50 | Weather Advisory & Schedule (Gantt):**
   - Run **Weather Advisory** (`Pune`, `concrete_pour`) -> live Open-Meteo `EXTERNAL` observation + deterministic `GO/CAUTION/NO-GO`.
   - Open **Schedule (Gantt)**: create 2 dependent tasks, drag bar to trigger conflict warning, shift past dependency end to resolve.
5. **3:50 – 5:00 | Crack Observation & Safety Check:**
   - Open **Crack Observation**: upload photo -> drag **Original vs Highlighted** slider -> show `OBSERVED` regions + structural disclaimer.
   - Open **Safety Check**: upload site photo -> show severity filters, cited region, and Claim Verifier uncertainty protection.
6. **5:00 – 6:15 | Daily Site Assistant, Construction Chatbot, Risk Register & Tests:**
   - Open **Daily Site Assistant**: sync Gantt tasks OR add a custom resource (`crane`) + dependent task -> click **Run Check** -> show instant task readiness & shortage breakdown.
   - Open **Construction Chatbot**: show permanent non-project header notice, ask a question, point out subtle `"AI"` tag (tooltip).
   - Open **Risk Register**: filter by `UNCERTAIN`, click **Print / Export PDF** -> close on mobile (`360px` drawer) & green `pytest` + `vitest` terminal output.

## 3. Outage Fallback Plan
- **If Gemini quota/network fails live:** Show deterministic modules (Planner, Valuation, OpenCV Crack, Gantt, Daily Assistant readiness checks) working cleanly plus honest `Provider fallback used` / `AI_UPSTREAM_ERROR` handling and mocked `pytest` suite.
- **If Open-Meteo fails:** Show SQLite cached locations (`locations` DB offline hit) and structured `502`/`504` weather error handling.
