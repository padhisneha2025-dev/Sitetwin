# Phase 6 — Project Demonstration Script & Checklist (5–7 Minutes)

## 1. Pre-Demo Checklist
- [ ] `.env` contains valid `GEMINI_API_KEY` (and `.env` is NOT tracked by `git status`).
- [ ] Terminal 1 running: `conda activate sitetwin` -> `python -m uvicorn backend.app.main:app --reload`
- [ ] Terminal 2 running: `conda activate sitetwin` -> `python -m streamlit run frontend/app.py`
- [ ] Sample test photos ready on desktop (1 clear site/crack photo, 1 blurry/dark photo or fake `.txt` renamed `.png` for edge-case demo).
- [ ] Screen recorder ready (1080p, clear mic audio, browser zoomed cleanly).

## 2. Rehearsed 6-Minute Walkthrough Script
1. **0:00 – 0:45 | Hook & Architecture:**
   - *"Generic AI wrappers hallucinate prices, weather, and safety verdicts. SiteTwin enforces one Evidence Ledger (`OBSERVED`, `AI_PREDICTED`, `CALCULATED`, `EXTERNAL`, `UNCERTAIN`) and a deterministic Claim Verifier."*
   - Show sidebar status (`API Online v0.1.0`) and `config/assumptions.yaml` concept.
2. **0:45 – 1:45 | Deterministic Engines (Planner & Valuation):**
   - Run **Construction Planner** (`1000 sq ft`, `2 floors`, `standard`) -> highlight `CALCULATED` badge, `assumptions_used`, and *"not a structural design"* disclaimer.
   - Run **Property Valuation**: first `Bengaluru` (`ESTIMATED`, `DEMO DATA` badge), then `Atlantis` -> show honest `INSUFFICIENT_DATA` (`UNCERTAIN`, no invented rate).
3. **1:45 – 2:45 | Live Weather Advisory:**
   - Run **Weather Advisory** (`Bengaluru`, `concrete_pour`) -> point out live Open-Meteo `EXTERNAL` observation + timestamp + deterministic `CALCULATED` `GO/CAUTION/NO-GO` verdict.
4. **2:45 – 4:15 | Vision Modules (Crack OpenCV & Safety Gemini + Claim Verifier):**
   - Run **Crack Observation** on a surface photo -> show side-by-side CLAHE/Canny overlay, region table (`OBSERVED`), and mandatory engineer referral warning.
   - Run **Safety Check** on a site photo -> show Gemini Vision hazards with `evidence_region` (`AI_PREDICTED`), and explain how `verifier.py` downgrades unclear/ungrounded claims to `UNCERTAIN`.
5. **4:15 – 5:30 | Daily Site Assistant, Chatbot & Evidence Ledger:**
   - Run **Daily Site Assistant** (`T1` ready, `T2` blocked by missing dep & worker shortage) -> show deterministic table + AI briefing.
   - Ask one question in **Construction Chatbot** -> highlight history trimming and honest *"no RAG"* notice.
   - Open **Evidence Ledger** tab -> show unified audit trail across all modules.
6. **5:30 – 6:00 | Verification & Close:**
   - Flash terminal showing `python -m pytest` passing and summarize SmartBridge Phase 1–6 evidence.

## 3. Network / API Outage Fallback Plan
- **If Gemini quota/network fails during live demo:** Point out that deterministic modules (Planner, Valuation, Crack OpenCV, Daily dependency checks) continue running at 100%, and demonstrate SiteTwin's **graceful degradation** (`UNCERTAIN` fallback in Daily Assistant & Chatbot) plus mocked `pytest` suite (`tests/api/test_remaining_apis.py`).
- **If Open-Meteo is unreachable:** Show structured `502`/`504` `ErrorResponse` handling in UI and run `pytest tests/api/test_weather_api.py`.
