from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx

from backend.app.core.config import load_assumptions
from backend.app.core.errors import AppError
from backend.app.db.ledger import save_finding
from backend.app.rules.weather_rules import evaluate_weather_rules
from backend.app.schemas.common import DataSource, Evidence, Finding, Provenance
from backend.app.schemas.weather import WeatherObservation, WeatherRequest, WeatherResponse


def _fetch_json(url: str, params: dict[str, Any], timeout: float, http_get: Any) -> dict[str, Any]:
    """Fetch external JSON cleanly, mapping timeouts and HTTP errors to AppError."""
    try:
        resp = http_get(url, params=params, timeout=timeout)
        resp.raise_for_status()
        return resp.json()
    except httpx.TimeoutException as exc:
        raise AppError("WEATHER_TIMEOUT", "Weather provider timed out.", 504, str(exc)) from exc
    except (httpx.HTTPError, ValueError) as exc:
        raise AppError("WEATHER_UPSTREAM_ERROR", "Weather provider failed.", 502, str(exc)) from exc


def _age_minutes(observed_iso: str) -> float:
    dt = datetime.fromisoformat(observed_iso)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return round(max(0.0, (datetime.now(timezone.utc) - dt).total_seconds() / 60.0), 2)


def run_weather(
    req: WeatherRequest,
    http_get: Any | None = None,
    db_path: Path | None = None,
    user_id: str | None = None,
    project_id: str | None = None,
) -> WeatherResponse:
    """Fetch live Open-Meteo observation, apply deterministic activity rules, and log Findings."""
    getter = http_get or httpx.get
    w_cfg = load_assumptions()["weather"]
    if req.activity not in w_cfg["activities"]:
        raise AppError("INVALID_ACTIVITY", f"Unknown activity: {req.activity}", 422)
    timeout = float(w_cfg["timeout_seconds"])
    geo = _fetch_json(w_cfg["geocode_url"], {"name": req.location.strip(), "count": 1, "format": "json"}, timeout, getter)
    results = geo.get("results") or []
    if not results:
        raise AppError("LOCATION_NOT_FOUND", f"Location not found: {req.location}", 404)
    loc = results[0]
    forecast = _fetch_json(
        w_cfg["forecast_url"],
        {"latitude": loc["latitude"], "longitude": loc["longitude"], "current": "temperature_2m,wind_speed_10m,rain", "timezone": "GMT"},
        timeout,
        getter,
    )
    cur = forecast.get("current") or {}
    for k in ("time", "temperature_2m", "wind_speed_10m", "rain"):
        if k not in cur or cur[k] is None:
            raise AppError("WEATHER_INVALID_PAYLOAD", f"Missing weather field: {k}", 502)

    age = _age_minutes(str(cur["time"]))
    obs = WeatherObservation(
        resolved_location=f"{loc['name']}, {loc.get('country', '')}".strip(", "),
        latitude=float(loc["latitude"]),
        longitude=float(loc["longitude"]),
        temperature_c=float(cur["temperature_2m"]),
        wind_kmh=float(cur["wind_speed_10m"]),
        rain_mm=float(cur["rain"]),
        observed_at=str(cur["time"]),
        age_minutes=age,
    )
    decision, reasons = evaluate_weather_rules(
        obs.temperature_c, obs.wind_kmh, obs.rain_mm, age, w_cfg["activities"][req.activity]
    )
    ds = DataSource(name="Open-Meteo Live Weather API", is_demo=False, effective_date=obs.observed_at[:10])
    ext_f = Finding(
        module="weather",
        claim=f"Observed {obs.temperature_c}C, wind {obs.wind_kmh} km/h, rain {obs.rain_mm} mm at {obs.resolved_location}",
        provenance=Provenance.EXTERNAL,
        evidence=[Evidence(source_type="api", reference=w_cfg["forecast_url"], detail=f"observed_at={obs.observed_at}")],
    )
    rule_f = Finding(
        module="weather",
        claim=f"{req.activity}: {decision} — {'; '.join(reasons)}",
        provenance=Provenance.CALCULATED,
        evidence=[Evidence(source_type="rule_engine", reference=f"weather.activities.{req.activity}", detail=f"age={age}m")],
    )
    save_finding(ext_f, db_path=db_path, user_id=user_id, project_id=project_id)
    save_finding(rule_f, db_path=db_path, user_id=user_id, project_id=project_id)
    return WeatherResponse(
        activity=req.activity, decision=decision, reasons=reasons, observation=obs,
        data_source=ds, external_finding=ext_f, rule_finding=rule_f,
    )
