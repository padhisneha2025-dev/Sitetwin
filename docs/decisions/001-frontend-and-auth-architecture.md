# ADR-001: Frontend Stack, Authentication & Scope Sizing (Dec 4 Deadline)

**Date:** 2026-12-02  
**Status:** Accepted  
**Decider:** Sneha (Solo, Deadline: 2026-12-04)

## Context
The initial Streamlit UI (`frontend/app.py`) cannot natively deliver a split-screen login/register flow, interactive drag-and-resize Gantt with live conflict re-validation, side-by-side image slider / detection overlay filter, or dark-first design-token dashboard without fragile CSS hacks. In addition, the initial build had no authentication, per-user/project isolation, or backend-driven option metadata.

## Decision
1. **Frontend Stack (Path A):** Adopt **React + Vite + TypeScript + Tailwind CSS**, using custom accessible glassmorphism components + **Recharts** for charts and a clean custom interactive Gantt component.
2. **Visual Identity Override ("Site control room at dusk"):** Warm graphite base (`#151311`), concrete grey frosted glass (`backdrop-filter: blur`), safety-amber primary accent (`#f59e0b`), muted brass secondary accent (`#c9a66b`), semantic-only emerald/amber/red/grey status colors. **Strictly forbidden:** any purple, violet, indigo, or blue brand/accent/chart colors (enforced by automated CI guard test). Supports "Reduce transparency" and `prefers-reduced-motion`.
2. **Legacy Preservation:** Archive the working Streamlit app under `legacy/` once the React app is scaffolded, and remove `legacy/` only in a documented commit after full feature parity is verified.
3. **Authentication & Isolation:** Implement real FastAPI auth (`users`, `projects`, `project_members`, `refresh_tokens`, `audit_log`), password hashing (`argon2` or `bcrypt`), login rate-limiting/lockout, short-lived JWT access tokens + `httpOnly`/`SameSite` refresh cookies, RBAC (`admin`, `site_manager`, `viewer`), and strict per-user/per-project ownership checks.
4. **De-Hardcoding:** Serve all dropdown options (quality tiers, weather activities, seeded locations), thresholds, and rates from backend config/SQLite endpoints; eliminate hardcoded defaults from UI and service code; enforce via CI-style pattern test.
5. **Timeboxing for Dec 4:** Prioritize Core Auth + Project Isolation + De-hardcoding + Dashboard Shell + 7 Tool Screens + Interactive Gantt + Safety Workspace + Auth/CI/E2E tests. Optional Tier 3 extras (`three.js` 3D panel, Command Palette) remain deferred unless buffer remains after core DoD passes.

## Consequences
- Requires Node.js + npm installed cleanly in the `sitetwin` Conda environment (`conda-forge nodejs`) to comply with Windows Application Control policies.
- Requires keeping existing 51 backend unit/API/edge tests passing (or cleanly updated for auth guards) at every step.
