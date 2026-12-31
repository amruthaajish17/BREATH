"""Tests for Phase 2 configuration and safe Supabase client initialization."""

from pathlib import Path
import sys
from unittest.mock import MagicMock

from fastapi.testclient import TestClient
import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import Settings  # noqa: E402
from app.db import supabase as supabase_module  # noqa: E402
from app.main import create_app  # noqa: E402


@pytest.fixture(autouse=True)
def clear_client_cache() -> None:
    """Ensure cached Supabase clients do not bleed across test cases."""
    supabase_module.clear_supabase_client_cache()


def test_settings_default_when_supabase_env_missing(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.delenv("SUPABASE_PUBLISHABLE_KEY", raising=False)

    settings = Settings(_env_file=None)

    assert settings.supabase_url is None
    assert settings.supabase_publishable_key is None
    assert settings.is_supabase_configured is False


def test_settings_loads_supabase_credentials_from_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SUPABASE_URL", "https://example-project.supabase.co")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_placeholder")

    settings = Settings(_env_file=None)

    assert settings.supabase_url == "https://example-project.supabase.co"
    assert settings.supabase_publishable_key == "sb_publishable_placeholder"
    assert settings.is_supabase_configured is True


def test_settings_treats_blank_supabase_values_as_none(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SUPABASE_URL", "   ")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "")

    settings = Settings(_env_file=None)

    assert settings.supabase_url is None
    assert settings.supabase_publishable_key is None
    assert settings.is_supabase_configured is False


def test_get_supabase_client_returns_none_when_unconfigured() -> None:
    settings = Settings(_env_file=None, supabase_url=None, supabase_publishable_key=None)

    client = supabase_module.get_supabase_client(settings)

    assert client is None


def test_get_supabase_client_initializes_when_configured(monkeypatch: pytest.MonkeyPatch) -> None:
    mock_client = MagicMock()
    mock_create_client = MagicMock(return_value=mock_client)
    monkeypatch.setattr(supabase_module, "create_client", mock_create_client)

    settings = Settings(
        _env_file=None,
        supabase_url="https://example-project.supabase.co",
        supabase_publishable_key="sb_publishable_placeholder",
    )

    client = supabase_module.get_supabase_client(settings)

    assert client is mock_client
    mock_create_client.assert_called_once_with(
        "https://example-project.supabase.co",
        "sb_publishable_placeholder",
    )


def test_get_supabase_client_handles_init_error_safely(monkeypatch: pytest.MonkeyPatch) -> None:
    def failing_create_client(url: str, key: str) -> None:
        raise ValueError("Invalid Supabase URL")

    monkeypatch.setattr(supabase_module, "create_client", failing_create_client)

    settings = Settings(
        _env_file=None,
        supabase_url="not-a-valid-url",
        supabase_publishable_key="sb_publishable_placeholder",
    )

    client = supabase_module.get_supabase_client(settings)

    assert client is None


def test_app_startup_succeeds_without_supabase_credentials(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.delenv("SUPABASE_PUBLISHABLE_KEY", raising=False)

    test_settings = Settings(_env_file=None)
    test_app = create_app(test_settings)

    with TestClient(test_app) as test_client:
        response = test_client.get("/api/v1/health")
        assert response.status_code == 200
        assert response.json() == {"status": "healthy", "service": "BREATH Backend"}
        assert test_app.state.supabase is None
