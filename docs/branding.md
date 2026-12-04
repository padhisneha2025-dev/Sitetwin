# SiteTwin Brand & Visual Identity Guide

**Theme:** *"Site control room at dusk"* — warm graphite, concrete frosted glass, safety amber, and muted brass.  
**Color Rule:** Strictly zero purple, violet, indigo, or cool blue across UI tokens, SVGs, charts, and docs (enforced by `tests/unit/test_guardrails.py`).

## Palette Tokens
- Primary Graphite Surface: `#151311` (`--st-bg`)
- Elevated Graphite Panel: `#1d1a17` (`--st-bg-elevated`)
- Safety Amber Accent: `#f59e0b` (`--st-accent`)
- Muted Brass Highlight: `#c9a66b` (`--st-brass`)
- Cream Ink / Foreground: `#f3efe9` (`--st-text`)
- Semantic Statuses: Emerald `#10b981`, Amber `#f59e0b`, Red `#ef4444`, Slate-Taupe `#8c857b`

## Brand Assets (`frontend/public/`)
- `frontend/public/favicon.svg` — Browser tab icon (replaces default purple Vite favicon)
- `frontend/public/brand/sitetwin-mark.svg` — Square architectural twin-tower mark (`64x64`) used in Login, AppShell sidebar, and Risk Register Print/PDF header
- `frontend/public/brand/sitetwin-wordmark.svg` — Full horizontal logo + `"SITE CONTROL ROOM"` wordmark (`260x64`) for README, docs, and demo title card
