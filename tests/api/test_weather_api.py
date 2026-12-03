from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace

import httpx
import pytest
from fastapi.testclient import TestClient

from backend.app.core.config import get_settings
from backend.app.core.errors import AppError
from backend.app.main import app
from backend.app.schemas.weather import WeatherRequest
from backend.app.services.weather_service import run_weather


def _fake_http_factory(wind: float = 10.0, age_min: int = 5, empty_geo: bool = False):
    obs_time = datetime.now(timezone.utc).replace(microsecond=0)
    from datetime import timedelta
    obs_str = (obs_time - timedelta(minutes=age_min)).strftime("%Y-%m-%dT%H:%M")

    def _fake_get(url: str, **_kwargs):
        if "geocoding" in url:
            data = {"results": [] if empty_geo else [{"name": "Bengaluru", "country": "India", "latitude": 12.97, "longitude": 77.59}]}
        else:
            data = {"current": {"time": obs_str, "temperature_2m": 26.0, "wind_speed_10m": wind, "rain": 0.0}}
        return SimpleNamespace(status_code=200, raise_for_status=lambda: None, json=lambda d=data: d)

    return _fake_get


def test_weather_service_mocked_go_and_nogo(tmp_path: Path) -> None:
    db = tmp_path / "w.db"
    from backend.app.db.database import init_db
    init_db(db)
    go = run_weather(WeatherRequest(location="Bengaluru", activity="crane_lift"), http_get=_fake_http_factory(wind=12.0), db_path=db)
    assert go.decision == "GO"
    assert go.external_finding.provenance == "EXTERNAL"
    assert go.rule_finding.provenance == "CALCULATED"

    nogo = run_weather(WeatherRequest(location="Bengaluru", activity="crane_lift"), http_get=_fake_http_factory(wind=45.0), db_path=db)
    assert nogo.decision == "NO-GO"


def test_weather_service_missing_location_and_timeout(tmp_path: Path) -> None:
    with pytest.raises(AppError) as nf:
        run_weather(WeatherRequest(location="Nowhere", activity="concrete_pour"), http_get=_fake_http_factory(empty_geo=True), db_path=tmp_path / "a.db")
    assert nf.value.status_code == 404

    def _timeout(*_a, **_kw):
        raise httpx.TimeoutException("timed out")

    with pytest.raises(AppError) as to:
        run_weather(WeatherRequest(location="Bengaluru", activity="concrete_pour"), http_get=_timeout, db_path=tmp_path / "b.db")
    assert to.value.status_code == 504


def test_weather_api_route_with_monkeypatch(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    from tests.conftest import register_and_login

    monkeypatch.setenv("DB_PATH", str(tmp_path / "w_api.db"))
    get_settings.cache_clear()
    monkeypatch.setattr("backend.app.services.weather_service.httpx.get", _fake_http_factory(wind=28.0))
    with TestClient(app) as client:
        headers = register_and_login(client)
        resp = client.post("/api/v1/weather", headers=headers, json={"location": "Bengaluru", "activity": "crane_lift"})
        assert resp.status_code == 200
        assert resp.json()["decision"] == "CAUTION"
    get_settings.cache_clear()
