from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from backend.app.core.config import get_settings, load_assumptions
from backend.app.core.errors import AppError
from backend.app.core.image_utils import validate_and_decode_image
from backend.app.main import app
from backend.app.schemas.weather import WeatherRequest
from backend.app.services.ai_service import generate_structured
from backend.app.services.weather_service import run_weather


def test_edge_image_uploads_empty_oversized_unsupported_corrupt() -> None:
    with pytest.raises(AppError) as e1:
        validate_and_decode_image(b"")
    assert e1.value.error_code == "EMPTY_IMAGE"

    max_bytes = int(load_assumptions()["uploads"]["max_image_bytes"])
    with pytest.raises(AppError) as e2:
        validate_and_decode_image(b"\x89PNG\r\n\x1a\n" + b"0" * max_bytes)
    assert e2.value.error_code == "IMAGE_TOO_LARGE"
    assert e2.value.status_code == 413

    with pytest.raises(AppError) as e3:
        validate_and_decode_image(b"GIF89a_not_supported")
    assert e3.value.error_code == "UNSUPPORTED_IMAGE_TYPE"

    with pytest.raises(AppError) as e4:
        validate_and_decode_image(b"\x89PNG\r\n\x1a\ncorrupt_payload")
    assert e4.value.error_code == "CORRUPT_IMAGE"


def test_edge_missing_config_and_stale_weather(tmp_path: Path) -> None:
    with pytest.raises(FileNotFoundError):
        load_assumptions(tmp_path / "does_not_exist.yaml")

    stale_ts = (datetime.now(timezone.utc) - timedelta(minutes=95)).strftime("%Y-%m-%dT%H:%M")

    def _stale_get(url: str, **_kw):
        data = (
            {"results": [{"name": "Pune", "country": "India", "latitude": 18.5, "longitude": 73.8}]}
            if "geocoding" in url
            else {"current": {"time": stale_ts, "temperature_2m": 25.0, "wind_speed_10m": 5.0, "rain": 0.0}}
        )
        return SimpleNamespace(status_code=200, raise_for_status=lambda: None, json=lambda d=data: d)

    from backend.app.db.database import init_db
    db = tmp_path / "stale.db"
    init_db(db)
    res = run_weather(WeatherRequest(location="Pune", activity="concrete_pour"), http_get=_stale_get, db_path=db)
    assert res.decision == "CAUTION"
    assert any("stale" in r.lower() for r in res.reasons)


def test_edge_invalid_dimensions_and_bad_llm_json(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    from tests.conftest import register_and_login

    monkeypatch.setenv("DB_PATH", str(tmp_path / "edge.db"))
    get_settings.cache_clear()
    with TestClient(app) as client:
        headers = register_and_login(client)
        assert client.post("/api/v1/planner", headers=headers, json={"area_sqft": 0, "floors": 1}).status_code == 422
        assert client.post("/api/v1/planner", headers=headers, json={"area_sqft": 1000, "floors": 0}).status_code == 422
        assert client.post("/api/v1/planner", headers=headers, json={"area_sqft": 1000, "floors": 1, "quality_tier": "gold"}).status_code == 422
        assert client.post("/api/v1/valuation", headers=headers, json={"location": "Mars", "area_sqft": 1000, "age_years": 2}).json()["status"] == "INSUFFICIENT_DATA"

    from pydantic import BaseModel

    class _Out(BaseModel):
        ok: bool

    fake = SimpleNamespace(models=SimpleNamespace(generate_content=lambda **_kw: SimpleNamespace(text="{bad")))
    with pytest.raises(AppError) as bad_json:
        generate_structured("test", _Out, client=fake)
    assert bad_json.value.status_code == 502
    get_settings.cache_clear()
