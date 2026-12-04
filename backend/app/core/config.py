from functools import lru_cache
from pathlib import Path
import secrets
from typing import Any

import yaml
from pydantic_settings import BaseSettings, SettingsConfigDict

_EPHEMERAL_DEV_SECRET = secrets.token_urlsafe(32)


class Settings(BaseSettings):
    """Runtime settings loaded from environment variables or .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    gemini_api_key: str = ""
    jwt_secret: str = ""
    app_env: str = "development"
    api_base_url: str = "http://127.0.0.1:8000"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    log_level: str = "INFO"
    assumptions_path: Path = Path("config/assumptions.yaml")
    db_path: Path = Path("data/sitetwin.db")
    seed_rates_path: Path = Path("data/rates_seed.json")
    seed_locations_path: Path = Path("data/locations_seed.json")
    upload_dir: Path = Path("data/uploads")
    google_client_id: str = ""
    google_client_secret: str = ""

    def effective_jwt_secret(self) -> str:
        """Return configured JWT_SECRET, or fail-fast in production if weak/missing."""
        secret = self.jwt_secret.strip()
        if self.app_env.lower() == "production":
            if len(secret) < 32:
                raise RuntimeError("APP_ENV=production requires JWT_SECRET of at least 32 characters.")
            if not self.cors_origins.strip():
                raise RuntimeError("APP_ENV=production requires explicit CORS_ORIGINS.")
            return secret
        return secret or _EPHEMERAL_DEV_SECRET

    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated CORS origins cleanly."""
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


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
