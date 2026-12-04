from pathlib import Path

from backend.app.core.config import load_assumptions, Settings


def test_load_assumptions_reads_version_and_ai_model() -> None:
    assumptions = load_assumptions(Path("config/assumptions.yaml"))
    assert assumptions["config_version"] == "1.0.0"
    assert assumptions["ai"]["model_id"] == "gemini-3.5-flash-lite"
    assert assumptions["ai"]["timeout_seconds"] >= 30
    assert assumptions["uploads"]["max_image_bytes"] == 5242880


def test_settings_defaults_without_secret_leak() -> None:
    settings = Settings(_env_file=None)
    assert settings.app_env == "development"
    assert settings.gemini_api_key == ""


def test_production_mode_refuses_weak_or_missing_jwt_secret() -> None:
    import pytest

    prod_bad = Settings(_env_file=None, app_env="production", jwt_secret="short")
    with pytest.raises(RuntimeError):
        prod_bad.effective_jwt_secret()

    prod_ok = Settings(_env_file=None, app_env="production", jwt_secret="a" * 32)
    assert len(prod_ok.effective_jwt_secret()) == 32
