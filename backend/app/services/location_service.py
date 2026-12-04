from contextlib import closing
from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Any

import httpx

from backend.app.core.config import load_assumptions
from backend.app.db.database import get_connection


def build_hierarchy_path(name: str, district: str = "", state: str = "", country: str = "") -> str:
    """Build a deduplicated human-readable hierarchy path such as 'Berhampur, Ganjam, Odisha, India'."""
    parts: list[str] = []
    for raw in (name, district, state, country):
        val = (raw or "").strip()
        if val and val.lower() not in {p.lower() for p in parts}:
            parts.append(val)
    return ", ".join(parts)


def _fetch_provider_results(
    term: str,
    url: str,
    timeout: float,
    max_retries: int,
    http_get: Any,
) -> list[dict[str, Any]]:
    """Call Open-Meteo geocoding endpoint with bounded timeout and retry."""
    for _attempt in range(max_retries + 1):
        try:
            resp = http_get(url, params={"name": term, "count": 6, "format": "json"}, timeout=timeout)
            if resp.status_code == 200:
                return list(resp.json().get("results") or [])
            return []
        except (httpx.HTTPError, ValueError):
            continue
    return []


def search_locations(
    query: str,
    db_path: Path | None = None,
    http_get: Any | None = None,
) -> list[dict[str, Any]]:
    """Search local cached/alias locations DB plus geocoding provider and annotate rate availability."""
    term = query.strip()
    if len(term) < 2:
        return []
    like = f"%{term.lower()}%"
    cfg = load_assumptions().get("locations", {})
    max_results = int(cfg.get("max_results", 8))

    with closing(get_connection(db_path)) as conn:
        rate_rows = conn.execute("SELECT location, rate_per_sqft, currency FROM valuation_rates").fetchall()
        rate_map = {r["location"].lower(): dict(r) for r in rate_rows}

        db_locs = conn.execute(
            """
            SELECT * FROM locations
            WHERE LOWER(name) LIKE ? OR LOWER(hierarchy_path) LIKE ? OR LOWER(aliases_json) LIKE ?
            ORDER BY name
            """,
            (like, like, like),
        ).fetchall()

        results: list[dict[str, Any]] = []
        seen_paths: set[str] = set()

        def _append_item(
            name: str,
            district: str,
            state: str,
            country: str,
            hierarchy: str,
            lat: float | None,
            lon: float | None,
            provider: str,
        ) -> None:
            key = f"{name.lower()}|{state.lower()}|{country.lower()}"
            if key in seen_paths:
                return
            seen_paths.add(key)
            rate_info = rate_map.get(name.lower())
            has_rate = rate_info is not None
            results.append(
                {
                    "name": name,
                    "district": district,
                    "state": state,
                    "country": country,
                    "hierarchy_path": hierarchy or build_hierarchy_path(name, district, state, country),
                    "latitude": lat,
                    "longitude": lon,
                    "has_rate": has_rate,
                    "rate_status": "Rated" if has_rate else "No rate data",
                    "rate_per_sqft": rate_info["rate_per_sqft"] if rate_info else None,
                    "provider": provider,
                }
            )

        # Include any rated DB cities matching the query even if not present in locations table
        for r_key, r_info in rate_map.items():
            if term.lower() in r_key and not any(d["name"].lower() == r_key for d in db_locs):
                _append_item(r_info["location"], "", "", "India", r_info["location"], None, None, "valuation_rates")

        for row in db_locs:
            _append_item(
                row["name"],
                row["district"],
                row["state"],
                row["country"],
                row["hierarchy_path"],
                row["latitude"],
                row["longitude"],
                row["provider"],
            )

        exact_or_strong_local = any(
            item["name"].lower().startswith(term.lower()) for item in results
        ) or any(term.lower() in (r["aliases_json"] or "").lower() for r in db_locs)
        if not exact_or_strong_local:
            getter = http_get or httpx.get
            geo_rows = _fetch_provider_results(
                term,
                url=str(cfg.get("geocode_url", "https://geocoding-api.open-meteo.com/v1/search")),
                timeout=float(cfg.get("timeout_seconds", 5)),
                max_retries=int(cfg.get("max_retries", 2)),
                http_get=getter,
            )
            now_iso = datetime.now(timezone.utc).isoformat()
            for g in geo_rows:
                name = str(g.get("name", "")).strip()
                if not name:
                    continue
                district = str(g.get("admin2", "")).strip()
                state = str(g.get("admin1", "")).strip()
                country = str(g.get("country", "")).strip()
                lat = float(g["latitude"]) if g.get("latitude") is not None else None
                lon = float(g["longitude"]) if g.get("longitude") is not None else None
                hierarchy = build_hierarchy_path(name, district, state, country)
                loc_id = f"geo-{g.get('id', name.lower().replace(' ', '-'))}"
                conn.execute(
                    """
                    INSERT OR IGNORE INTO locations
                    (id, name, district, state, country, hierarchy_path, aliases_json, latitude, longitude, provider, cached_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (loc_id, name, district, state, country, hierarchy, json.dumps([]), lat, lon, "open-meteo", now_iso),
                )
                _append_item(name, district, state, country, hierarchy, lat, lon, "open-meteo")
            conn.commit()

    results.sort(key=lambda item: (0 if item["has_rate"] else 1, 0 if item["name"].lower().startswith(term.lower()) else 1, item["name"].lower()))
    return results[:max_results]
