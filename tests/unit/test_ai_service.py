from types import SimpleNamespace
import pytest
from pydantic import BaseModel

from backend.app.core.config import get_settings
from backend.app.core.errors import AppError
from backend.app.services.ai_service import generate_structured


class _SampleOut(BaseModel):
    label: str


class _FakeModels:
    def __init__(self, payloads: list[str]) -> None:
        self._payloads = iter(payloads)

    def generate_content(self, **_kwargs) -> SimpleNamespace:
        return SimpleNamespace(text=next(self._payloads))


def test_missing_api_key_raises_503(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "")
    get_settings.cache_clear()
    with pytest.raises(AppError) as exc:
        generate_structured("hi", _SampleOut)
    assert exc.value.error_code == "AI_NOT_CONFIGURED"
    assert exc.value.status_code == 503
    get_settings.cache_clear()


def test_retry_recovers_from_single_bad_json() -> None:
    fake_client = SimpleNamespace(models=_FakeModels(["not-json", '{"label": "ok"}']))
    res = generate_structured("hi", _SampleOut, client=fake_client)
    assert res.label == "ok"


def test_repeated_bad_json_raises_502() -> None:
    fake_client = SimpleNamespace(models=_FakeModels(["bad-1", "bad-2"]))
    with pytest.raises(AppError) as exc:
        generate_structured("hi", _SampleOut, client=fake_client)
    assert exc.value.error_code == "AI_INVALID_JSON"
    assert exc.value.status_code == 502


def test_placeholder_api_key_raises_503(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "your_gemini_api_key_here")
    get_settings.cache_clear()
    with pytest.raises(AppError) as exc:
        generate_structured("hi", _SampleOut)
    assert exc.value.error_code == "AI_NOT_CONFIGURED"
    assert exc.value.status_code == 503
    get_settings.cache_clear()
