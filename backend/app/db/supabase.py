"""Safe, modular Supabase client initialization for the BREATH backend."""

from functools import lru_cache
import logging

from fastapi import HTTPException, status
from supabase import Client, ClientOptions, create_client

from app.core.config import Settings, get_settings

logger = logging.getLogger("breath.backend.db")


@lru_cache(maxsize=4)
def _build_cached_client(url: str, publishable_key: str) -> Client:
    """Create and cache a Supabase client for a given credential pair."""
    return create_client(url, publishable_key)


def clear_supabase_client_cache() -> None:
    """Clear cached Supabase client instances (useful in tests)."""
    _build_cached_client.cache_clear()


def get_supabase_client(settings: Settings | None = None) -> Client | None:
    """
    Return an initialized Supabase Client if credentials are configured, else None.

    Never raises when credentials are missing so FastAPI startup and offline tests
    continue to work cleanly.
    """
    app_settings = settings or get_settings()
    if not app_settings.is_supabase_configured:
        logger.info("Supabase credentials are not configured; skipping client initialization.")
        return None

    try:
        client = _build_cached_client(
            app_settings.supabase_url,  # type: ignore[arg-type]
            app_settings.supabase_publishable_key,  # type: ignore[arg-type]
        )
        return client
    except Exception as exc:
        # Log only the exception type so credentials or URLs are never exposed in logs.
        logger.warning("Failed to initialize Supabase client (%s).", type(exc).__name__)
        return None


def init_supabase_client(settings: Settings | None = None) -> Client | None:
    """Initialize Supabase during FastAPI startup without failing if unconfigured."""
    client = get_supabase_client(settings)
    if client is not None:
        logger.info("Supabase client initialized.")
    return client


def require_supabase_client() -> Client:
    """FastAPI dependency for routes that require an active Supabase client."""
    client = get_supabase_client()
    if client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase client is not configured.",
        )
    return client


def create_user_supabase_client(
    access_token: str,
    settings: Settings | None = None,
) -> Client:
    """
    Create a request-scoped Supabase client authenticated as the end user.

    Passing the user's Bearer JWT ensures PostgreSQL RLS policies evaluate
    auth.uid() for that specific user without mutating any shared client.
    """
    app_settings = settings or get_settings()
    if not app_settings.is_supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase client is not configured.",
        )

    options = ClientOptions(headers={"Authorization": f"Bearer {access_token}"})
    return create_client(
        app_settings.supabase_url,  # type: ignore[arg-type]
        app_settings.supabase_publishable_key,  # type: ignore[arg-type]
        options=options,
    )
