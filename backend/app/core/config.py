"""Centralized environment-based configuration using Pydantic Settings."""

from functools import lru_cache
from pathlib import Path
from typing import Annotated, Any

from pydantic import Field, field_validator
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
    max_export_rows: int = Field(default=10000, ge=1, le=100000)

    # Alert evaluation (disabled by default until clinician-approved thresholds exist)
    alert_evaluation_enabled: bool = False
    alert_default_cooldown_seconds: int = Field(default=900, ge=0, le=86400)

    # Optional external notification provider settings (never invent or hardcode credentials)
    smtp_host: str | None = None
    smtp_port: int = Field(default=587, ge=1, le=65535)
    smtp_username: str | None = None
    smtp_password: str | None = None
    smtp_from_email: str | None = None
    smtp_use_tls: bool = True

    push_webhook_url: str | None = None
    push_api_key: str | None = None

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @field_validator(
        "supabase_url",
        "supabase_publishable_key",
        "smtp_host",
        "smtp_username",
        "smtp_password",
        "smtp_from_email",
        "push_webhook_url",
        "push_api_key",
        mode="before",
    )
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

    @property
    def is_email_configured(self) -> bool:
        """Return True when SMTP host and sender address are configured."""
        return bool(self.smtp_host and self.smtp_from_email)

    @property
    def is_push_configured(self) -> bool:
        """Return True when a push notification webhook endpoint is configured."""
        return bool(self.push_webhook_url)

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
