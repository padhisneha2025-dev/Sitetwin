from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.app.core.config import get_settings
from backend.app.main import app
from backend.app.services.auth_service import register_user
from tests.conftest import register_and_login


def test_project_summary_empty_state_and_gantt_conflict_detection(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("DB_PATH", str(tmp_path / "ws.db"))
    get_settings.cache_clear()
    with TestClient(app) as client:
        headers = register_and_login(client)
        proj = client.post("/api/v1/projects", headers=headers, json={"name": "Dusk Block", "location": "Pune"}).json()
        pid = proj["id"]

        # New project starts strictly empty (zero fake KPIs)
        empty_sum = client.get(f"/api/v1/projects/{pid}/summary", headers=headers).json()
        assert empty_sum["findings_count"] == 0
        assert empty_sum["task_count"] == 0
        assert empty_sum["avg_task_progress"] is None
        assert empty_sum["latest_plan_claim"] is None

        t1 = client.post(
            f"/api/v1/projects/{pid}/tasks",
            headers=headers,
            json={"name": "Foundation", "start_day": 0, "duration_days": 5, "percent_complete": 40},
        ).json()
        t2 = client.post(
            f"/api/v1/projects/{pid}/tasks",
            headers=headers,
            json={"name": "Columns", "start_day": 2, "duration_days": 4, "depends_on": [t1["id"]]},
        ).json()
        assert len(t2["conflicts"]) == 1

        # Dragging Columns to start day 5 resolves the overlap conflict
        moved = client.patch(
            f"/api/v1/projects/{pid}/tasks/{t2['id']}",
            headers=headers,
            json={"start_day": 5},
        ).json()
        assert moved["conflicts"] == []

        # Non-member cannot read tasks
        headers_b = register_and_login(client, email="other@site.com", password="Password1", full_name="Other")
        assert client.get(f"/api/v1/projects/{pid}/tasks", headers=headers_b).status_code == 403
    get_settings.cache_clear()


def test_admin_rate_and_role_editors_require_admin_and_audit(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    db = tmp_path / "admin.db"
    monkeypatch.setenv("DB_PATH", str(db))
    get_settings.cache_clear()
    with TestClient(app) as client:
        mgr_headers = register_and_login(client, email="mgr@site.com", password="Password1", full_name="Mgr")
        assert client.get("/api/v1/admin/rates", headers=mgr_headers).status_code == 403

        register_user("admin@site.com", "Password1", "Admin", role="admin", db_path=db)
        adm_login = client.post("/api/v1/auth/login", json={"email": "admin@site.com", "password": "Password1"}).json()
        adm_headers = {"Authorization": f"Bearer {adm_login['access_token']}"}

        put = client.put(
            "/api/v1/admin/rates",
            headers=adm_headers,
            json={"location": "Kochi", "rate_per_sqft": 5900.0, "currency": "INR", "source": "District Registry", "effective_date": "2026-12-03", "is_demo": False},
        )
        assert put.status_code == 200
        audit = client.get("/api/v1/admin/audit", headers=adm_headers).json()
        assert any(row["action"] == "RATE_UPSERT" for row in audit)

        csv_bytes = b"location,rate_per_sqft,currency,source,effective_date,is_demo\nPuri,5200,INR,District Registry,2026-12-03,0\n"
        assert client.post("/api/v1/admin/rates/import", headers=mgr_headers, files={"file": ("rates.csv", csv_bytes, "text/csv")}).status_code == 403
        imp = client.post("/api/v1/admin/rates/import", headers=adm_headers, files={"file": ("rates.csv", csv_bytes, "text/csv")})
        assert imp.status_code == 200
        assert imp.json()["imported_count"] == 1
        audit_after = client.get("/api/v1/admin/audit", headers=adm_headers).json()
        assert any(row["action"] == "RATE_CSV_IMPORT" for row in audit_after)

        bad_proj = client.post("/api/v1/projects", headers=mgr_headers, json={"name": "Bad; Name", "location": "Pune"})
        assert bad_proj.status_code == 422
    get_settings.cache_clear()


def test_location_search_returns_rated_city_and_unrated_hierarchy(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    import httpx

    monkeypatch.setenv("DB_PATH", str(tmp_path / "loc.db"))
    get_settings.cache_clear()
    monkeypatch.setattr(
        "backend.app.services.location_service.httpx.get",
        lambda *_a, **_kw: (_ for _ in ()).throw(httpx.ConnectError("offline")),
    )
    with TestClient(app) as client:
        headers = register_and_login(client)
        rated = client.get("/api/v1/locations/search?q=Pun", headers=headers)
        assert rated.status_code == 200
        assert any(item["name"] == "Pune" and item["has_rate"] is True and item["rate_status"] == "Rated" for item in rated.json())

        unrated = client.get("/api/v1/locations/search?q=Ber", headers=headers)
        assert unrated.status_code == 200
        rows = unrated.json()
        assert any(
            item["name"] == "Berhampur"
            and "Ganjam" in item["hierarchy_path"]
            and "Odisha" in item["hierarchy_path"]
            and item["has_rate"] is False
            and item["rate_status"] == "No rate data"
            for item in rows
        )
    get_settings.cache_clear()
