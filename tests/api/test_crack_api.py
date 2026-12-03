from pathlib import Path

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient

from backend.app.core.config import get_settings
from backend.app.main import app
from tests.conftest import register_and_login


def test_crack_endpoint_valid_png_and_fake_upload(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("DB_PATH", str(tmp_path / "crack_api.db"))
    get_settings.cache_clear()

    img = np.full((180, 180, 3), 220, dtype=np.uint8)
    cv2.line(img, (20, 90), (160, 95), (15, 15, 15), thickness=3)
    ok, png = cv2.imencode(".png", img)
    assert ok

    with TestClient(app) as client:
        headers = register_and_login(client)
        resp = client.post("/api/v1/crack", headers=headers, files={"file": ("wall.png", png.tobytes(), "image/png")})
        assert resp.status_code == 200
        body = resp.json()
        assert body["region_count"] >= 1
        assert body["finding"]["provenance"] == "OBSERVED"
        assert len(body["overlay_png_base64"]) > 0

        bad = client.post("/api/v1/crack", headers=headers, files={"file": ("fake.png", b"hello", "image/png")})
        assert bad.status_code == 400
        assert bad.json()["error_code"] == "UNSUPPORTED_IMAGE_TYPE"
    get_settings.cache_clear()
