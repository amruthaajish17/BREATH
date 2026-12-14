"""Centralized environment-based configuration using Pydantic Settings."""

from functools import lru_cache
from pathlib import Path
from typing import Annotated, Any

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Application settings loaded from environment variables or backend/.env."""

    app_name: str = "BREATH Backend"
    app_version: str = "0.1.0"
    api_v1_prefix: str = "/api/v1"
    debug: bool = False
    allowed_origins: Annotated[list[str], NoDecode] = [
        "http://localhost:3000",
        "http://localhost:5173",
    ]
    supabase_url: str | None = None
    supabase_publishable_key: str | None = None

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @field_validator("supabase_url", "supabase_publishable_key", mode="before")
    @classmethod
    def normalize_optional_str(cls, value: Any) -> str | None:
        """Convert blank or whitespace-only credential strings to None."""
        if value is None:
            return None
        stripped = str(value).strip()
        return stripped or None

    @property
    def is_supabase_configured(self) -> bool:
        """Return True when both Supabase URL and publishable key are set."""
        return bool(self.supabase_url and self.supabase_publishable_key)

    @field_validator("allowed_origins", mode="before")
    @classmethod
    def parse_allowed_origins(cls, value: Any) -> list[str]:
        """Support comma-separated strings or JSON/list values for CORS origins."""
        if isinstance(value, str):
            stripped = value.strip()
            if not stripped:
                return []
            if stripped.startswith("["):
                import json

                parsed = json.loads(stripped)
                if isinstance(parsed, list):
                    return [str(item).strip() for item in parsed if str(item).strip()]
            return [origin.strip() for origin in stripped.split(",") if origin.strip()]
        if isinstance(value, list):
            return [str(item).strip() for item in value if str(item).strip()]
        raise ValueError("ALLOWED_ORIGINS must be a comma-separated string or list of strings.")


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance so configuration is read once."""
    return Settings()
