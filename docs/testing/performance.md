# Performance & Latency Measurements (`docs/testing/performance.md`)

**Date Measured:** 2026-12-02  
**Machine / Runtime:** Windows, Conda environment `sitetwin` (`Python 3.11.18`)  
**Method:** In-process FastAPI `TestClient` via [scripts/benchmark_endpoints.py](file:///c:/Users/padhi/Desktop/SiteTwin/scripts/benchmark_endpoints.py), 5 sequential runs per endpoint using `time.perf_counter()` and `statistics.median`.  
**Mocking Scope:** Open-Meteo (`weather`) and Gemini (`safety`, `chat`) were mocked to isolate local API, validation, OpenCV, and SQLite latency; `daily-assistant` ran with `include_ai_summary=false`. Live network round-trips to Open-Meteo and Gemini add external WAN latency on top of these local figures.

| Endpoint | Runs | Median Latency (ms) | Notes |
|---|---:|---:|---|
| `GET /health` | 5 | 2.27 | Liveness check |
| `POST /api/v1/planner` | 5 | 12.62 | YAML config + deterministic math + SQLite Ledger insert |
| `POST /api/v1/valuation` | 5 | 12.65 | SQLite rate lookup + range math + Ledger insert |
| `POST /api/v1/weather (mocked)` | 5 | 14.33 | Validation + rule evaluation + 2 Ledger inserts (external HTTP mocked) |
| `POST /api/v1/crack` | 5 | 18.62 | PNG decode + OpenCV CLAHE/Canny/contours + PNG encode + Ledger insert |
| `POST /api/v1/safety (mocked)` | 5 | 7.78 | Magic-byte decode + Claim Verifier + Ledger insert (Gemini mocked) |
| `POST /api/v1/daily-assistant (no AI)` | 5 | 5.64 | Dependency & resource-gap check + Ledger insert |
| `POST /api/v1/chat (mocked)` | 5 | 12.65 | History trimming + Ledger insert (Gemini mocked) |
| `GET /api/v1/ledger` | 5 | 3.4 | SQLite query + Pydantic deserialization |
