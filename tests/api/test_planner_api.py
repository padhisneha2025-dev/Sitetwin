from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.app.core.config import get_settings
from backend.app.main import app
from tests.conftest import register_and_login


def test_planner_endpoint_and_ledger_round_trip(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("DB_PATH", str(tmp_path / "api.db"))
    get_settings.cache_clear()
    with TestClient(app) as client:
        headers = register_and_login(client)
        resp = client.post(
            "/api/v1/planner",
            headers=headers,
            json={"area_sqft": 1000, "floors": 1, "quality_tier": "standard"},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["cement_bags"] == 400.0
        assert body["finding"]["provenance"] == "CALCULATED"

        ledger = client.get("/api/v1/ledger", headers=headers, params={"module": "planner"})
        assert ledger.status_code == 200
        assert len(ledger.json()) == 1

        bad = client.post("/api/v1/planner", headers=headers, json={"area_sqft": -10, "floors": 1})
        assert bad.status_code == 422
    get_settings.cache_clear()
