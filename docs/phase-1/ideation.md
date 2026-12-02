# Phase 1 — Brainstorming & Ideation (SiteTwin)

## 1. Problem Framing
Small-to-mid-scale construction sites rely on disconnected spreadsheets, messaging chats, and ad-hoc calculators for material estimation, property valuation, weather checks, surface crack logging, and safety reviews. Generic AI wrappers worsen the problem by inventing prices, guessing structural safety from blurry photos, or overriding weather stop-work limits without showing provenance.

**Core Thesis:** *"Use AI for interpretation, deterministic code for calculation, and attach an Evidence Ledger receipt to every single claim."*

## 2. User Personas
1. **Aarav — Site Engineer:** Needs fast weather GO/CAUTION/NO-GO checks before concrete pours or crane lifts, daily task-dependency visibility, and a way to log surface crack photos with clear escalation boundaries.
2. **Meera — Project Estimator / Owner:** Needs repeatable preliminary material quantities, baseline budget estimates, and transparent rate-table property valuations that never fabricate numbers for unrated cities.
3. **Vikram — Safety Officer / Reviewer:** Needs quick photo screening for visible PPE/housekeeping hazards with explicit evidence regions and uncertainty flags on unclear images.

## 3. Empathy Map (Site Engineer)
- **Thinks & Feels:** Pressured by tight pour schedules; worried about rain/wind delays or missing safety gear causing accidents or rework.
- **Sees:** Fragmented PDFs, WhatsApp site photos without timestamps, inconsistent contractor thumb-rule numbers.
- **Says & Does:** Calls supervisors to confirm cement/steel counts, checks weather apps manually, takes photos of wall cracks hoping for quick triage.
- **Pains:** AI tools hallucinating figures; unverified estimates; lack of audit trail for why a task was halted.
- **Gains:** One unified interface separating measured/calculated facts from AI predictions with explicit limitations.

## 4. Brainstorming & Discarded Alternatives

| Idea Considered | Decision | Why Accepted / Discarded |
|---|---|---|
| Pure LLM chatbot for all 7 tasks | **Discarded** | Fails arithmetic repeatability, hallucinates rates/weather, zero auditability. |
| Microservices + Celery + Postgres | **Discarded** | Over-engineered for a solo 2-day prototype; SQLite + FastAPI is faster to deploy, test, and explain. |
| Custom CNN training for cracks on 1-day timeline | **Discarded** | Risk of unverified accuracy claims & training overhead; classical OpenCV (CLAHE + Canny + contour filter) is transparent and honest. |
| Hardcoded static weather & city prices | **Discarded** | Dishonest; replaced with live Open-Meteo API + explicit `DEMO DATA` SQLite rate table returning `INSUFFICIENT_DATA` on missing cities. |
| **SiteTwin Evidence Ledger + Claim Verifier** | **Selected** | Gives all 7 tools one shared `Provenance` spine (`OBSERVED`, `AI_PREDICTED`, `CALCULATED`, `EXTERNAL`, `UNCERTAIN`) and deterministic AI guardrails. |

## 5. Ideation Matrix

| Criterion (1–5) | Generic LLM Wrapper | Spreadsheet + Static Script | SiteTwin (Evidence Spine + Deterministic + AI) |
|---|---:|---:|---:|
| Arithmetic & Rule Reliability | 1 | 5 | **5** |
| Multimodal Photo Handling | 4 | 1 | **5** |
| Auditability & Honesty | 1 | 3 | **5** |
| Solo Build Feasibility (Dec 3) | 5 | 4 | **4** |
| **Total** | 11 | 13 | **19** |
