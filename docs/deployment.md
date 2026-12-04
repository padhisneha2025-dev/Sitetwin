# SiteTwin — Deployment & Production Checklist (`docs/deployment.md`)

## 1. Local Full-Stack Run (Windows Conda `sitetwin`)
1. Activate Conda (`Python 3.11.18`, `Node 22+`):
   ```powershell
   conda activate sitetwin
   ```
2. Copy `.env.example` to `.env` and fill in `GEMINI_API_KEY`.
3. Terminal 1 — FastAPI Backend (with SQLite WAL enabled automatically):
   ```powershell
   python -m uvicorn backend.app.main:app --reload
   ```
4. Terminal 2 — React + Vite Frontend:
   ```powershell
   cd frontend
   npm run dev
   ```
   Open `http://localhost:5173`.

### Real Phone Verification on Local Wi-Fi (LAN)
1. Start backend listening on LAN (`--host 0.0.0.0 --port 8000`) and temporarily add `http://<YOUR_PC_LAN_IP>:5173` to `CORS_ORIGINS` in `.env`.
2. Start Vite with `--host` (`npm run dev -- --host`) and set `VITE_API_BASE_URL=http://<YOUR_PC_LAN_IP>:8000` in `frontend/.env.local` (gitignored).
3. Open `http://<YOUR_PC_LAN_IP>:5173` on mobile to verify `360px`–`430px` drawer nav, Gantt scroll, and `>=44px` touch inputs.

---

## 2. Cloud Production Deployment (Render / Railway Backend + Vercel / Netlify Frontend)
Because SiteTwin separates build-time React bundles from runtime FastAPI API configuration:

1. **Backend (FastAPI + Persistent SQLite Volume):**
   - Set environment variables:
     - `APP_ENV=production`
     - `JWT_SECRET=<32+ random characters>` (startup intentionally fails fast if shorter)
     - `GEMINI_API_KEY=<real Gemini key>`
     - `CORS_ORIGINS=https://<your-frontend-domain>`
     - `DB_PATH=/var/data/sitetwin.db` *(mount persistent disk/volume at `/var/data` so users, projects, rates, locations, and findings survive restarts!)*
   - Start command: `uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT`
2. **Frontend (Vite Static Build):**
   - Root directory: `frontend`
   - Build command: `npm ci && npm run build`
   - Output directory: `dist`
   - Environment variable: `VITE_API_BASE_URL=https://<your-backend-domain>`
3. **HTTPS Cookie Requirement:**
   - In `production`, `auth_routes.py` sets `secure=True` on `sitetwin_refresh`. Note that cross-site domains (e.g., `vercel.app` -> `onrender.com`) require HTTPS and `SameSite=none` (or hosting both behind the same root domain/proxy so `SameSite=lax` works smoothly).

---

## 3. Clean Submission ZIP Packaging
Run from the repository root to package source code, docs, tests, and config without `.env`, `.venv`, `node_modules`, or runtime SQLite `.db` files:

```powershell
python scripts/build_submission_zip.py
```
Outputs `dist_submission/SiteTwin_Submission.zip`.
