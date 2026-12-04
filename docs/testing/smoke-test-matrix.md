# Stage 1 — End-to-End Smoke Test Matrix (`docs/testing/smoke-test-matrix.md`)

**Test Environment:** Local `uvicorn` (`http://127.0.0.1:8000`) + Vite React UI (`http://localhost:5173`)  
**Rule:** Every row records actual input, expected result, actual observed output, pass/fail, and real log/screenshot evidence.

| # | Flow / Module | Input Used | Expected Result | Actual Result | Pass/Fail | Evidence |
|---|---|---|---|---|---|---|
| 1 | Register & Login | New email + `Password1` | `201` register, `200` login + cookie + JWT | Pending live run | Pending | — |
| 2 | Wrong Password & Protected Route | Wrong pw; unauthenticated `/projects` | `401` generic message; `401` on `/projects` | Pending live run | Pending | — |
| 3 | Logout & Session Clear | Click Sign Out / `POST /auth/logout` | Cookie cleared, redirect to Login | Pending live run | Pending | — |
| 4 | Construction Planner | `1000` sqft, `1` floor, `standard`, `residential` | `CALCULATED` breakdown + disclaimer | Pending live run | Pending | — |
| 5 | Property Valuation (Rated + Unrated) | `Pune` (`1000` sqft, age `0`); `Atlantis` | `ESTIMATED` (`DEMO DATA`); `INSUFFICIENT_DATA` + rate action | Pending live run | Pending | — |
| 6 | Weather Advisory | `Pune`, `concrete_pour` | Live Open-Meteo `EXTERNAL` + `GO/CAUTION/NO-GO` | Pending live run | Pending | — |
| 7 | Location Search & Selection | Search `"Pun"` / `"Beng"` | Matching site locations returned & selectable | Pending live run | Pending | — |
| 8 | Crack Observation | Synthetic or site PNG upload | `OBSERVED` regions + before/after slider | Pending live run | Pending | — |
| 9 | Safety Check | Site photo PNG upload | Gemini Vision JSON + Claim Verifier badges (or honest key error) | Pending live run | Pending | — |
| 10 | Daily Site Assistant | Project tasks + `workers=4` | Deterministic gaps (`CALCULATED`) + summary/fallback | Pending live run | Pending | — |
| 11 | Construction Chatbot | `"What is M20 concrete curing?"` | Gemini reply + `"no RAG"` notice (or honest key error) | Pending live run | Pending | — |
| 12 | Dashboard & Risk Ledger | Empty new project -> populated after tools | Honest empty hints first; real KPIs & findings after | Pending live run | Pending | — |
