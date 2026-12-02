# Activity 1.2 — `requirements.txt` & Environment Setup

- **Objective:** Establish an isolated, reproducible Python environment with minimal justified dependencies and secret hygiene.
- **Requirement:** Configure Git ignore rules, `.env.example`, `requirements.txt`, and verify all libraries import cleanly.
- **Implementation Approach:** Initialized Git with `.gitignore` excluding `.env` and runtime DBs; resolved Windows Application Control block on Python 3.15 `.venv` by running inside `sitetwin` Conda environment (`Python 3.11.18`).
- **Source Files:** `requirements.txt`, `.env.example`, `.gitignore`, `pytest.ini`, `backend/app/core/config.py`
- **Tests Performed:** Import verification across all 12 dependencies + `tests/unit/test_config.py` + `tests/api/test_health.py`.
- **Actual Verification Result:** `ALL 12 IMPORTS OK` verified in `sitetwin`; `test_config.py` (2 passed) and `test_health.py` (1 passed) passed in `python -m pytest -v`.
- **Evidence:** [requirements.txt](file:///c:/Users/padhi/Desktop/SiteTwin/requirements.txt), [config.py](file:///c:/Users/padhi/Desktop/SiteTwin/backend/app/core/config.py)
- **Limitations:** Windows Application Control blocks `.venv\Scripts\pip.exe` and Python 3.15 unsigned `.pyd` extensions; use `conda activate sitetwin` + `python -m ...`.
- **Repository Path:** `docs/smartbridge/activities/activity-1.2.md`
- **Completion Status:** Completed
