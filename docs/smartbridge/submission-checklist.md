# SmartBridge SkillWallet Submission Checklist

## 1. Code ZIP Upload (SkillWallet Portal)
- [ ] Run `git status` and confirm `.env` and `data/*.db` are **NOT** included in any ZIP or commit.
- [ ] Run `python -m pytest -v` after final edit and confirm 100% pass.
- [ ] Create clean project ZIP containing `backend/`, `frontend/`, `config/`, `data/rates_seed.json`, `docs/`, `scripts/`, `tests/`, `.env.example`, `requirements.txt`, `pytest.ini`, `README.md`, `instructions.md`, `agent.md` (exclude `.venv/`, `__pycache__/`, `.pytest_cache/`, `.env`, `data/*.db`).

## 2. Project Documentation Drive Link
- [ ] Export combined project documentation (Phase 1–6 docs + 15 Activity sheets + Traceability & Kanban maps + Testing/Performance results) to PDF/Google Doc.
- [ ] Upload to Google Drive -> Share -> **"Anyone with the link: Viewer"**.
- [ ] **Logged-out Check:** Open the Drive URL in an Incognito/Private browser window without signing in and confirm it loads cleanly.

## 3. Project Demo Video Drive Link
- [ ] Record 5–7 minute walkthrough following `docs/demonstration/demo-script.md`.
- [ ] Upload video to Google Drive -> Share -> **"Anyone with the link: Viewer"**.
- [ ] **Logged-out Check:** Open the video Drive URL in an Incognito/Private browser window and confirm playback works.

## 4. SkillWallet Kanban Board (18 Cards)
- [ ] Move all 18 Kanban cards from `In Progress` / `Testing / Review` to `Completed` only after verifying each deliverable.
