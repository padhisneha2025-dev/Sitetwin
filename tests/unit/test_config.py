from pathlib import Path

from backend.app.core.config import load_assumptions, Settings


def test_load_assumptions_reads_version_and_ai_model() -> None:
    assumptions = load_assumptions(Path("config/assumptions.yaml"))
    assert assumptions["config_version"] == "1.0.0"
    assert assumptions["ai"]["model_id"] == "gemini-2.5-flash"
    assert assumptions["uploads"]["max_image_bytes"] == 5242880


def test_settings_defaults_without_secret_leak() -> None:
    settings = Settings(_env_file=None)
    assert settings.app_env == "development"
    assert settings.gemini_api_key == ""
