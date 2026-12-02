from functools import lru_cache
from pathlib import Path
from typing import Any

import yaml
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings loaded from environment variables or .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    gemini_api_key: str = ""
    app_env: str = "development"
    api_base_url: str = "http://127.0.0.1:8000"
    log_level: str = "INFO"
    assumptions_path: Path = Path("config/assumptions.yaml")
    db_path: Path = Path("data/sitetwin.db")


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached runtime settings instance."""
    return Settings()


def load_assumptions(path: Path | None = None) -> dict[str, Any]:
    """Load versioned non-secret engineering assumptions from YAML."""
    target = path or get_settings().assumptions_path
    if not target.exists():
        raise FileNotFoundError(f"Assumptions file not found: {target}")
    data = yaml.safe_load(target.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise ValueError(f"Assumptions YAML must be a mapping: {target}")
    return data


def extract_numeric(entry: Any) -> float:
    """Extract float from either a scalar config entry or a {value, unit, source} dict."""
    return float(entry["value"]) if isinstance(entry, dict) else float(entry)
