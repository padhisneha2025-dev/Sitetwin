# ADR-003: Location Hierarchy Database & Geocoding Provider Choice

**Date:** 2026-12-04  
**Status:** Accepted  
**Decider:** Sneha (Solo, SiteTwin Engineering)

## Context
Users searching for construction sites outside the four seeded reference cities (for example `"Berhampur"`, `"Brahmapur"`, `"Bhubaneswar"`, `"Cuttack"`) need:
1. Instant autocomplete returning full administrative hierarchy (city, district, state, country — e.g. `"Berhampur, Ganjam, Odisha, India"`) and verified coordinates.
2. Clear separation between places that have a stored rate (`"Rated"`) vs places without a rate (`"No rate data"`), while still allowing unrated places to be selected cleanly for Weather or Custom-Rate Valuation.
3. Offline resilience, alias lookup, bounded timeouts/retries, and minimal external API traffic.

## Decision
1. **Primary Geocoding Provider:** Adopt the **Open-Meteo Geocoding API** (`https://geocoding-api.open-meteo.com/v1/search`), already aligned with the Weather Advisory module (`assumptions.yaml`).
2. **Local SQLite `locations` Cache + Hierarchy/Aliases:** Persist resolved places in SQLite (`locations` table with `name`, `district`, `state`, `country`, `hierarchy_path`, `aliases_json`, `latitude`, `longitude`, `provider`, `cached_at`), seeded with common Indian site locations & aliases (`data/locations_seed.json`, without any rate tables) and populated incrementally on cache miss.
3. **Client Debounce & Server Retry:** Debounce keystrokes (`200ms`) in `LocationSearchInput.tsx`, enforce `timeout_seconds: 5` and bounded `max_retries: 2` in `location_service.py`, and fail gracefully back to local DB results when offline.

## Provider Terms & Attribution
- **API Access:** Free for non-commercial / academic / prototype evaluation without an API key (`open-meteo.com/en/terms`). Commercial production deployment at scale requires an Open-Meteo commercial plan or self-hosted GeoNames index.
- **Attribution:** Geographic names and coordinates returned via Open-Meteo Geocoding are derived from **GeoNames** (`geonames.org`), licensed under **Creative Commons Attribution 4.0 (CC-BY 4.0)**, credited in `docs/decisions/` and SiteTwin documentation.

## Consequences
- Zero external geocoding keys or secrets are required in `.env`.
- Repeated searches for cached locations or known aliases resolve purely from SQLite with sub-millisecond latency even offline.
- Rated vs unrated valuation state remains strictly governed by `valuation_rates`, preserving SiteTwin's no-fake-data rule.
