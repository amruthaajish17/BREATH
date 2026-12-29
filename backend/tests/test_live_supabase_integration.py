"""Optional live Supabase integration tests (skipped unless RUN_LIVE_SUPABASE_TESTS=1)."""

import os

import pytest

from app.core.config import get_settings
from app.db.supabase import get_supabase_client

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(
        os.getenv("RUN_LIVE_SUPABASE_TESTS") != "1",
        reason="Live Supabase integration tests run only when RUN_LIVE_SUPABASE_TESTS=1.",
    ),
]


def test_live_supabase_client_and_readonly_rpc() -> None:
    settings = get_settings()
    assert settings.is_supabase_configured, "Supabase env configuration is required for live tests."

    client = get_supabase_client(settings)
    assert client is not None

    resp = client.rpc(
        "authenticate_sensor_device",
        {
            "p_device_identifier": "__integration_probe__",
            "p_device_secret_hash": "0" * 64,
        },
    ).execute()
    assert isinstance(resp.data, list)
    assert resp.data == []


@pytest.mark.parametrize(
    "table_name",
    [
        "profiles",
        "patient_profiles",
        "caregiver_patient_links",
        "sensor_devices",
        "sensor_readings",
    ],
)
def test_live_rls_blocks_anonymous_table_reads(table_name: str) -> None:
    client = get_supabase_client()
    assert client is not None

    resp = client.table(table_name).select("*").limit(1).execute()
    assert resp.data == []
