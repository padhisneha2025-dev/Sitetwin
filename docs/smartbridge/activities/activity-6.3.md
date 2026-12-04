# Activity 6.3 — Deployment Readiness, Benchmarking & Documentation

- **Objective:** Measure endpoint latencies, document setup/usage/limitations honestly, and prepare demonstration & submission packages.
- **Requirement:** Record measured median latencies, write `README.md`, `instructions.md`, `agent.md`, demo script, and submission checklist.
- **Implementation Approach:** Measured 5-run median latencies across all 9 endpoints via `scripts/benchmark_endpoints.py`; documented all setup steps, limitations, and rehearsed 6-minute demo script.
- **Source Files:** `README.md`, `instructions.md`, `agent.md`, `LICENSE`, `.github/workflows/ci.yml`, `docs/deployment.md`, `docs/branding.md`, `scripts/benchmark_endpoints.py`, `scripts/build_submission_zip.py`, `docs/testing/performance.md`, `docs/demonstration/demo-script.md`
- **Tests Performed:** `scripts/benchmark_endpoints.py` + full `pytest` & React `vitest` / `lint` / `build` checks.
- **Actual Verification Result:** Automated suites verified locally; submission ZIP builder & GitHub CI workflow added.
- **Evidence:** [performance.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/testing/performance.md), [README.md](file:///c:/Users/padhi/Desktop/SiteTwin/README.md), [deployment.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/deployment.md), [demo-script.md](file:///c:/Users/padhi/Desktop/SiteTwin/docs/demonstration/demo-script.md)
- **Limitations:** Requires pushing to GitHub remote (`Stage 5`), optional cloud deployment (`Stage 6`), and Drive upload of Docs PDF + 5–7 min video (`Stage 7–8`).
- **Repository Path:** `docs/smartbridge/activities/activity-6.3.md`
- **Completion Status:** Completed
