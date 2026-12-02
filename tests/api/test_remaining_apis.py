from pathlib import Path
from types import SimpleNamespace

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient

from backend.app.core.config import get_settings
from backend.app.main import app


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
        s_resp = client.post("/api/v1/safety", files={"file": ("site.png", png.tobytes(), "image/png")})
        assert s_resp.status_code == 200
        assert s_resp.json()["findings"][0]["provenance"] == "AI_PREDICTED"

        d_resp = client.post(
            "/api/v1/daily-assistant",
            json={"tasks": [{"id": "T1", "name": "Pour", "depends_on": [], "required_resources": {"workers": 2}}], "available_resources": {"workers": 2}, "include_ai_summary": True},
        )
        assert d_resp.status_code == 200
        assert d_resp.json()["ready_tasks"] == ["T1"]
        assert d_resp.json()["summary_finding"]["provenance"] == "UNCERTAIN"

        c_resp = client.post("/api/v1/chat", json={"message": "What is curing?", "history": []})
        assert c_resp.status_code == 200
        assert "no rag" in c_resp.json()["disclaimer"].lower()
        assert client.post("/api/v1/chat", json={"message": "", "history": []}).status_code == 422

    get_settings.cache_clear()
