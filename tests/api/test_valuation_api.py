from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.app.core.config import get_settings
from backend.app.main import app
from tests.conftest import register_and_login


def test_valuation_api_found_and_insufficient_data(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("DB_PATH", str(tmp_path / "val_api.db"))
    get_settings.cache_clear()
    with TestClient(app) as client:
        headers = register_and_login(client)
        ok = client.post("/api/v1/valuation", headers=headers, json={"location": "Pune", "area_sqft": 1000, "age_years": 0})
        assert ok.status_code == 200
        assert ok.json()["status"] == "ESTIMATED"
        assert ok.json()["data_source"]["is_demo"] is True

        miss = client.post("/api/v1/valuation", headers=headers, json={"location": "UnknownCity", "area_sqft": 1000, "age_years": 5})
        assert miss.status_code == 200
        assert miss.json()["status"] == "INSUFFICIENT_DATA"
    get_settings.cache_clear()
