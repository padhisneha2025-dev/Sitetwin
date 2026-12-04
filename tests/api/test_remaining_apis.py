from pathlib import Path
from types import SimpleNamespace

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient

from backend.app.core.config import get_settings
from backend.app.main import app
from tests.conftest import register_and_login


def test_safety_daily_and_chat_endpoints_mocked(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("DB_PATH", str(tmp_path / "rem_api.db"))
    monkeypatch.setenv("GEMINI_API_KEY", "")
    get_settings.cache_clear()

    ok, png = cv2.imencode(".png", np.full((60, 60, 3), 200, dtype=np.uint8))
    assert ok

    safety_json = (
        '{"image_clarity":"clear","summary":"OK","observations":'
        '[{"hazard":"Open edge","severity":"medium","evidence_region":"left","recommended_action":"Add rail"}]}'
    )
    monkeypatch.setattr(
        "backend.app.services.safety_service.generate_structured",
        lambda *_a, **_kw: __import__("backend.app.schemas.safety", fromlist=["SafetyAIOutput"]).SafetyAIOutput.model_validate_json(safety_json),
    )
    monkeypatch.setattr("backend.app.services.chat_service.generate_text", lambda *_a, **_kw: "Use IS 456 curing guidelines.")

    with TestClient(app) as client:
        headers = register_and_login(client)
        s_resp = client.post("/api/v1/safety", headers=headers, files={"file": ("site.png", png.tobytes(), "image/png")})
        assert s_resp.status_code == 200
        assert s_resp.json()["findings"][0]["provenance"] == "AI_PREDICTED"

        d_resp = client.post(
            "/api/v1/daily-assistant",
            headers=headers,
            json={"tasks": [{"id": "T1", "name": "Pour", "depends_on": [], "required_resources": {"workers": 2}}], "available_resources": {"workers": 2}, "include_ai_summary": True},
        )
        assert d_resp.status_code == 200
        assert d_resp.json()["ready_tasks"] == ["T1"]
        assert d_resp.json()["summary_finding"]["provenance"] == "UNCERTAIN"

        c_resp = client.post("/api/v1/chat", headers=headers, json={"message": "What is curing?", "history": []})
        assert c_resp.status_code == 200
        assert "no rag" in c_resp.json()["disclaimer"].lower()
        assert client.post("/api/v1/chat", headers=headers, json={"message": "", "history": []}).status_code == 422

    get_settings.cache_clear()


def test_daily_assistant_accepts_gantt_uuid_tasks(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("DB_PATH", str(tmp_path / "daily_gantt.db"))
    monkeypatch.setenv("GEMINI_API_KEY", "")
    get_settings.cache_clear()

    with TestClient(app) as client:
        headers = register_and_login(client)
        proj = client.post("/api/v1/projects", headers=headers, json={"name": "Tower A", "location": "Pune"}).json()
        created = client.post(
            f"/api/v1/projects/{proj['id']}/tasks",
            headers=headers,
            json={"name": "Slab Pour", "start_day": 0, "duration_days": 2, "required_resources": {"workers": 4}},
        )
        assert created.status_code == 201
        gantt_tasks = client.get(f"/api/v1/projects/{proj['id']}/tasks", headers=headers).json()
        assert len(gantt_tasks[0]["id"]) == 36

        resp = client.post(
            f"/api/v1/daily-assistant?project_id={proj['id']}",
            headers=headers,
            json={"tasks": gantt_tasks, "completed_ids": [], "available_resources": {"workers": 6}, "include_ai_summary": False},
        )
        assert resp.status_code == 200
        assert resp.json()["ready_tasks"] == [gantt_tasks[0]["id"]]

    get_settings.cache_clear()
