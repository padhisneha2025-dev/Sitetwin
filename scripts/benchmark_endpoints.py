import statistics
import sys
import tempfile
import time
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import cv2
import numpy as np
from fastapi.testclient import TestClient

from backend.app.core.config import get_settings
from backend.app.main import app
from backend.app.schemas.safety import SafetyAIOutput


def measure(fn, runs: int = 5) -> float:
    samples = []
    for _ in range(runs):
        t0 = time.perf_counter()
        resp = fn()
        assert resp.status_code == 200
        samples.append((time.perf_counter() - t0) * 1000.0)
    return round(statistics.median(samples), 2)


def main() -> None:
    ok, png = cv2.imencode(".png", np.full((180, 180, 3), 220, dtype=np.uint8))
    assert ok
    png_bytes = png.tobytes()

    with tempfile.TemporaryDirectory() as tmp:
        import os
        os.environ["DB_PATH"] = str(Path(tmp) / "bench.db")
        get_settings.cache_clear()
        fake_weather = lambda url, **_kw: SimpleNamespace(
            status_code=200,
            raise_for_status=lambda: None,
            json=lambda: (
                {"results": [{"name": "Bengaluru", "country": "India", "latitude": 12.97, "longitude": 77.59}]}
                if "geocoding" in url
                else {"current": {"time": "2026-12-02T10:30", "temperature_2m": 25.0, "wind_speed_10m": 10.0, "rain": 0.0}}
            ),
        )
        fake_safety = SafetyAIOutput(image_clarity="clear", summary="OK", observations=[])

        with (
            patch("backend.app.services.weather_service.httpx.get", fake_weather),
            patch("backend.app.services.safety_service.generate_structured", return_value=fake_safety),
            patch("backend.app.services.chat_service.generate_text", return_value="General guidance."),
            TestClient(app) as client,
        ):
            cases = [
                ("GET /health", lambda: client.get("/health")),
                ("POST /api/v1/planner", lambda: client.post("/api/v1/planner", json={"area_sqft": 1000, "floors": 1, "quality_tier": "standard"})),
                ("POST /api/v1/valuation", lambda: client.post("/api/v1/valuation", json={"location": "Bengaluru", "area_sqft": 1000, "age_years": 5})),
                ("POST /api/v1/weather (mocked)", lambda: client.post("/api/v1/weather", json={"location": "Bengaluru", "activity": "concrete_pour"})),
                ("POST /api/v1/crack", lambda: client.post("/api/v1/crack", files={"file": ("w.png", png_bytes, "image/png")})),
                ("POST /api/v1/safety (mocked)", lambda: client.post("/api/v1/safety", files={"file": ("s.png", png_bytes, "image/png")})),
                ("POST /api/v1/daily-assistant (no AI)", lambda: client.post("/api/v1/daily-assistant", json={"tasks": [{"id": "T1", "name": "Pour", "depends_on": [], "required_resources": {"workers": 2}}], "available_resources": {"workers": 2}, "include_ai_summary": False})),
                ("POST /api/v1/chat (mocked)", lambda: client.post("/api/v1/chat", json={"message": "What is curing?", "history": []})),
                ("GET /api/v1/ledger", lambda: client.get("/api/v1/ledger")),
            ]
            print("| Endpoint | Runs | Median Latency (ms) |")
            print("|---|---:|---:|")
            for name, fn in cases:
                print(f"| {name} | 5 | {measure(fn)} |")


if __name__ == "__main__":
    main()
