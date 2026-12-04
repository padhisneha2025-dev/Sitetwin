from fastapi.testclient import TestClient

from backend.app.main import app

client = TestClient(app)


def test_health_returns_ok_payload() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "sitetwin-api"
    assert body["version"] == "0.1.0"
    assert "timestamp" in body


def test_single_origin_spa_serving_preserves_api_404(tmp_path, monkeypatch) -> None:
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<html><body>SiteTwin SPA</body></html>", encoding="utf-8")
    (tmp_path / "assets" / "app.js").write_text("console.log('ok');", encoding="utf-8")

    monkeypatch.setenv("FRONTEND_DIST", str(tmp_path))
    monkeypatch.setenv("SERVE_FRONTEND", "true")

    root_res = client.get("/")
    assert root_res.status_code == 200
    assert "SiteTwin SPA" in root_res.text

    route_res = client.get("/schedule")
    assert route_res.status_code == 200
    assert "SiteTwin SPA" in route_res.text

    asset_res = client.get("/assets/app.js")
    assert asset_res.status_code == 200
    assert "console.log" in asset_res.text

    api_404 = client.get("/api/v1/does-not-exist")
    assert api_404.status_code == 404
