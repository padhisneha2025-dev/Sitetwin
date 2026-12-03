from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.app.core.config import get_settings
from backend.app.main import app
from backend.app.services.auth_service import register_user
from tests.conftest import register_and_login


def test_unauthenticated_access_is_denied(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DB_PATH", str(tmp_path / "unauth.db"))
    get_settings.cache_clear()
    with TestClient(app) as client:
        assert client.post("/api/v1/planner", json={"area_sqft": 1000, "floors": 1}).status_code == 401
        assert client.get("/api/v1/ledger").status_code == 401
        assert client.get("/api/v1/projects").status_code == 401
    get_settings.cache_clear()


def test_register_login_lockout_refresh_rotation_and_logout(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("DB_PATH", str(tmp_path / "auth.db"))
    get_settings.cache_clear()
    with TestClient(app) as client:
        bad_pw = client.post("/api/v1/auth/register", json={"email": "a@site.com", "password": "onlyletters", "full_name": "Alice"})
        assert bad_pw.status_code == 422

        reg = client.post("/api/v1/auth/register", json={"email": "alice@site.com", "password": "Password1", "full_name": "Alice"})
        assert reg.status_code == 201
        assert reg.json()["role"] == "site_manager"

        dup = client.post("/api/v1/auth/register", json={"email": "ALICE@site.com", "password": "Password1", "full_name": "Alice"})
        assert dup.status_code == 409

        # Wrong password and unknown email produce identical message; 5 failures lock account
        unknown = client.post("/api/v1/auth/login", json={"email": "nobody@site.com", "password": "Wrong123"})
        wrong = client.post("/api/v1/auth/login", json={"email": "alice@site.com", "password": "Wrong123"})
        assert unknown.status_code == 401 and wrong.status_code == 401
        assert unknown.json()["message"] == wrong.json()["message"]

        for _ in range(3):
            assert client.post("/api/v1/auth/login", json={"email": "alice@site.com", "password": "Wrong123"}).status_code == 401
        locked = client.post("/api/v1/auth/login", json={"email": "alice@site.com", "password": "Wrong123"})
        assert locked.status_code == 429

        # Fresh user tests refresh rotation + logout + honest forgot-password
        register_and_login(client, email="bob@site.com", password="Password1", full_name="Bob")
        old_cookie = client.cookies.get("sitetwin_refresh")
        assert old_cookie
        refreshed = client.post("/api/v1/auth/refresh")
        assert refreshed.status_code == 200
        assert client.cookies.get("sitetwin_refresh") != old_cookie

        # Replay of old rotated cookie fails
        replay = TestClient(app)
        replay.cookies.set("sitetwin_refresh", old_cookie)
        assert replay.post("/api/v1/auth/refresh").status_code == 401

        assert client.post("/api/v1/auth/logout").status_code == 200
        assert client.post("/api/v1/auth/forgot-password", json={"email": "bob@site.com"}).json()["status"] == "not_configured"
        assert client.get("/api/v1/auth/google/status").json()["configured"] is False
    get_settings.cache_clear()


def test_role_enforcement_and_cross_user_project_isolation(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    db = tmp_path / "iso.db"
    monkeypatch.setenv("DB_PATH", str(db))
    get_settings.cache_clear()
    with TestClient(app) as client:
        headers_a = register_and_login(client, email="owner_a@site.com", password="Password1", full_name="Owner A")
        proj = client.post("/api/v1/projects", headers=headers_a, json={"name": "Tower A", "location": "Pune"})
        assert proj.status_code == 201
        pid = proj.json()["id"]

        assert client.post(
            "/api/v1/planner",
            headers=headers_a,
            params={"project_id": pid},
            json={"area_sqft": 1000, "floors": 1, "quality_tier": "standard"},
        ).status_code == 200

        # User B must not list or read User A's project or findings
        headers_b = register_and_login(client, email="user_b@site.com", password="Password1", full_name="User B")
        assert client.get("/api/v1/projects", headers=headers_b).json() == []
        assert client.get(f"/api/v1/projects/{pid}", headers=headers_b).status_code == 403
        assert client.post(
            "/api/v1/planner",
            headers=headers_b,
            params={"project_id": pid},
            json={"area_sqft": 500, "floors": 1, "quality_tier": "standard"},
        ).status_code == 403
        assert client.get("/api/v1/ledger", headers=headers_b, params={"project_id": pid}).status_code == 403

        # Viewer role cannot mutate planner or create project, but can read ledger
        register_user("viewer@site.com", "Password1", "Viewer", role="viewer", db_path=db)
        v_login = client.post("/api/v1/auth/login", json={"email": "viewer@site.com", "password": "Password1"})
        v_headers = {"Authorization": f"Bearer {v_login.json()['access_token']}"}
        assert client.post("/api/v1/planner", headers=v_headers, json={"area_sqft": 1000, "floors": 1}).status_code == 403
        assert client.post("/api/v1/projects", headers=v_headers, json={"name": "Blocked", "location": "Pune"}).status_code == 403
        assert client.get("/api/v1/ledger", headers=v_headers).status_code == 200
    get_settings.cache_clear()
