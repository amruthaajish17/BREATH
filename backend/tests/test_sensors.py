"""Tests for Phase 4 sensor migration, schemas, security, and API endpoints."""

from datetime import datetime, timedelta, timezone
from pathlib import Path
import sys
from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import uuid4

from fastapi.testclient import TestClient
from pydantic import ValidationError
import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core import security  # noqa: E402
from app.db.supabase import require_supabase_client  # noqa: E402
from app.main import app  # noqa: E402
from app.schemas.sensor import SensorReadingCreate  # noqa: E402

MIGRATION_002_PATH = BACKEND_DIR / "supabase" / "migrations" / "002_phase4_sensor_tables.sql"


@pytest.fixture(autouse=True)
def reset_dependency_overrides() -> None:
    yield
    app.dependency_overrides.clear()


def _make_reading_row(patient_id: str, device_id: str, heart_rate: float = 84.0) -> dict:
    now_iso = "2026-12-14T02:30:00+00:00"
    return {
        "id": str(uuid4()),
        "device_id": device_id,
        "patient_id": patient_id,
        "heart_rate": heart_rate,
        "spo2": 97.5,
        "body_temperature": 36.8,
        "room_temperature": 25.4,
        "humidity": 54.0,
        "air_quality": 145.0,
        "recorded_at": now_iso,
        "received_at": now_iso,
        "created_at": now_iso,
    }


def _mock_user_auth_client(
    monkeypatch: pytest.MonkeyPatch,
    user_id: str,
    role: str,
    email: str = "user@example.com",
    table_client: MagicMock | None = None,
) -> MagicMock:
    """Mock Supabase JWT verification and user-scoped profile lookup."""
    anon_client = MagicMock()
    anon_client.auth.get_user.return_value = SimpleNamespace(
        user=SimpleNamespace(id=user_id, email=email)
    )
    app.dependency_overrides[require_supabase_client] = lambda: anon_client

    user_client = table_client or MagicMock()
    profile_execute = MagicMock(
        return_value=SimpleNamespace(data=[{"id": user_id, "email": email, "role": role}])
    )
    profile_chain = MagicMock()
    profile_chain.select.return_value = profile_chain
    profile_chain.eq.return_value = profile_chain
    profile_chain.limit.return_value = profile_chain
    profile_chain.execute = profile_execute

    original_table = user_client.table

    def route_table(name: str) -> MagicMock:
        if name == "profiles":
            return profile_chain
        return original_table(name)

    user_client.table = MagicMock(side_effect=route_table)
    monkeypatch.setattr(security, "create_user_supabase_client", lambda token: user_client)

    from app.api import sensors as sensors_api

    monkeypatch.setattr(sensors_api, "create_user_supabase_client", lambda token: user_client)
    return user_client


# ----------------------------------------------------------------------------
# Migration 002 verification
# ----------------------------------------------------------------------------
def test_migration_002_defines_sensor_tables_constraints_and_rls() -> None:
    assert MIGRATION_002_PATH.exists()
    sql = MIGRATION_002_PATH.read_text(encoding="utf-8")

    assert "CREATE TABLE IF NOT EXISTS public.sensor_devices" in sql
    assert "CREATE TABLE IF NOT EXISTS public.sensor_readings" in sql
    assert "device_secret_hash TEXT NOT NULL" in sql
    assert "ALTER TABLE public.sensor_devices ENABLE ROW LEVEL SECURITY;" in sql
    assert "ALTER TABLE public.sensor_readings ENABLE ROW LEVEL SECURITY;" in sql
    assert "public.can_caregiver_view_patient(patient_id)" in sql
    assert "public.authenticate_sensor_device" in sql
    assert "public.ingest_sensor_reading" in sql
    assert "service_role" not in sql.lower()


# ----------------------------------------------------------------------------
# Device submission & authentication (POST /api/v1/sensors/readings)
# ----------------------------------------------------------------------------
def test_valid_sensor_reading_submission() -> None:
    patient_id = str(uuid4())
    device_id = str(uuid4())
    raw_secret = "esp32-super-secret-token"
    expected_hash = security.hash_device_secret(raw_secret)
    stored_row = _make_reading_row(patient_id=patient_id, device_id=device_id)

    mock_supabase = MagicMock()

    def fake_rpc(fn_name: str, params: dict) -> MagicMock:
        call = MagicMock()
        if fn_name == "authenticate_sensor_device":
            assert params["p_device_identifier"] == "esp32-breath-01"
            assert params["p_device_secret_hash"] == expected_hash
            call.execute.return_value = SimpleNamespace(
                data=[
                    {
                        "id": device_id,
                        "patient_id": patient_id,
                        "device_name": "ESP32 Wearable 1",
                        "device_identifier": "esp32-breath-01",
                        "is_active": True,
                    }
                ]
            )
        elif fn_name == "ingest_sensor_reading":
            assert params["p_device_identifier"] == "esp32-breath-01"
            assert params["p_device_secret_hash"] == expected_hash
            assert params["p_heart_rate"] == 84.0
            call.execute.return_value = SimpleNamespace(data=[stored_row])
        else:
            raise AssertionError(f"Unexpected RPC call: {fn_name}")
        return call

    mock_supabase.rpc.side_effect = fake_rpc
    app.dependency_overrides[require_supabase_client] = lambda: mock_supabase

    client = TestClient(app)
    response = client.post(
        "/api/v1/sensors/readings",
        headers={
            "X-Device-ID": "esp32-breath-01",
            "X-Device-Secret": raw_secret,
        },
        json={
            "heart_rate": 84.0,
            "spo2": 97.5,
            "body_temperature": 36.8,
            "room_temperature": 25.4,
            "humidity": 54.0,
            "air_quality": 145.0,
            "recorded_at": "2026-12-14T02:30:00Z",
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert body["status"] == "accepted"
    assert body["reading"]["patient_id"] == patient_id
    assert body["reading"]["device_id"] == device_id
    assert "device_secret_hash" not in str(body)


def test_invalid_or_missing_measurements_rejected() -> None:
    mock_device = security.AuthenticatedDevice(
        id=uuid4(),
        patient_id=uuid4(),
        device_name="ESP32 Wearable 1",
        device_identifier="esp32-breath-01",
        is_active=True,
        secret_hash="a" * 64,
    )
    app.dependency_overrides[security.get_current_device] = lambda: mock_device
    app.dependency_overrides[require_supabase_client] = lambda: MagicMock()

    client = TestClient(app)

    # All measurements omitted
    resp_empty = client.post(
        "/api/v1/sensors/readings",
        json={"recorded_at": "2026-12-14T02:30:00Z"},
    )
    assert resp_empty.status_code == 422

    # Out-of-range physiological and environmental values
    resp_invalid = client.post(
        "/api/v1/sensors/readings",
        json={
            "heart_rate": 400.0,
            "spo2": 105.0,
            "humidity": -10.0,
            "recorded_at": "2026-12-14T02:30:00Z",
        },
    )
    assert resp_invalid.status_code == 422

    # Untrusted payload attempting to supply patient_id must be rejected
    resp_spoofed_patient = client.post(
        "/api/v1/sensors/readings",
        json={
            "patient_id": str(uuid4()),
            "heart_rate": 80.0,
            "recorded_at": "2026-12-14T02:30:00Z",
        },
    )
    assert resp_spoofed_patient.status_code == 422


def test_unauthorized_device_submission_rejected() -> None:
    mock_supabase = MagicMock()
    mock_supabase.rpc.return_value.execute.return_value = SimpleNamespace(data=[])
    app.dependency_overrides[require_supabase_client] = lambda: mock_supabase

    client = TestClient(app)

    # Missing device headers
    resp_missing = client.post(
        "/api/v1/sensors/readings",
        json={"heart_rate": 80.0, "recorded_at": "2026-12-14T02:30:00Z"},
    )
    assert resp_missing.status_code == 401

    # Invalid device secret / unregistered device
    resp_bad_secret = client.post(
        "/api/v1/sensors/readings",
        headers={"X-Device-ID": "esp32-unknown", "X-Device-Secret": "wrong-secret"},
        json={"heart_rate": 80.0, "recorded_at": "2026-12-14T02:30:00Z"},
    )
    assert resp_bad_secret.status_code == 401


def test_inactive_device_submission_rejected() -> None:
    mock_supabase = MagicMock()
    mock_supabase.rpc.return_value.execute.return_value = SimpleNamespace(
        data=[
            {
                "id": str(uuid4()),
                "patient_id": str(uuid4()),
                "device_name": "Retired ESP32",
                "device_identifier": "esp32-old-01",
                "is_active": False,
            }
        ]
    )
    app.dependency_overrides[require_supabase_client] = lambda: mock_supabase

    client = TestClient(app)
    response = client.post(
        "/api/v1/sensors/readings",
        headers={"X-Device-ID": "esp32-old-01", "X-Device-Secret": "some-secret"},
        json={"heart_rate": 80.0, "recorded_at": "2026-12-14T02:30:00Z"},
    )
    assert response.status_code == 403
    assert "inactive" in response.json()["detail"].lower()


# ----------------------------------------------------------------------------
# Historical & latest retrieval + patient access restrictions
# ----------------------------------------------------------------------------
def test_historical_readings_retrieval_with_filters_and_pagination(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    patient_id = str(uuid4())
    device_id = str(uuid4())
    rows = [_make_reading_row(patient_id=patient_id, device_id=device_id, heart_rate=78.0)]

    readings_query = MagicMock()
    readings_query.select.return_value = readings_query
    readings_query.eq.return_value = readings_query
    readings_query.gte.return_value = readings_query
    readings_query.lte.return_value = readings_query
    readings_query.order.return_value = readings_query
    readings_query.range.return_value = readings_query
    readings_query.execute.return_value = SimpleNamespace(data=rows, count=1)

    user_client = MagicMock()
    user_client.table.return_value = readings_query
    _mock_user_auth_client(monkeypatch, user_id=patient_id, role="patient", table_client=user_client)

    client = TestClient(app)
    response = client.get(
        "/api/v1/sensors/readings",
        headers={"Authorization": "Bearer valid-patient-jwt"},
        params={
            "start_date": "2026-12-01T00:00:00Z",
            "end_date": "2026-12-15T00:00:00Z",
            "limit": 10,
            "offset": 0,
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["limit"] == 10
    assert body["offset"] == 0
    assert len(body["items"]) == 1
    assert body["items"][0]["patient_id"] == patient_id

    # Verify query explicitly filtered by the authenticated patient's ID
    readings_query.eq.assert_called_with("patient_id", patient_id)
    readings_query.range.assert_called_with(0, 9)


def test_latest_reading_retrieval_and_empty_case(monkeypatch: pytest.MonkeyPatch) -> None:
    patient_id = str(uuid4())
    device_id = str(uuid4())
    latest_row = _make_reading_row(patient_id=patient_id, device_id=device_id, heart_rate=91.0)

    readings_query = MagicMock()
    readings_query.select.return_value = readings_query
    readings_query.eq.return_value = readings_query
    readings_query.order.return_value = readings_query
    readings_query.limit.return_value = readings_query
    readings_query.execute.return_value = SimpleNamespace(data=[latest_row])

    user_client = MagicMock()
    user_client.table.return_value = readings_query
    _mock_user_auth_client(monkeypatch, user_id=patient_id, role="patient", table_client=user_client)

    client = TestClient(app)
    resp_ok = client.get(
        "/api/v1/sensors/latest",
        headers={"Authorization": "Bearer valid-patient-jwt"},
    )
    assert resp_ok.status_code == 200
    assert resp_ok.json()["heart_rate"] == 91.0
    assert resp_ok.json()["patient_id"] == patient_id

    # Empty history returns 404
    readings_query.execute.return_value = SimpleNamespace(data=[])
    resp_empty = client.get(
        "/api/v1/sensors/latest",
        headers={"Authorization": "Bearer valid-patient-jwt"},
    )
    assert resp_empty.status_code == 404


def test_patient_access_restrictions_block_unauthenticated_and_caregivers(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    client = TestClient(app)

    # Unauthenticated access blocked
    app.dependency_overrides[require_supabase_client] = lambda: MagicMock()
    assert client.get("/api/v1/sensors/readings").status_code == 401
    assert client.get("/api/v1/sensors/latest").status_code == 401

    # Caregiver account cannot use patient-only reading or device registration routes
    caregiver_id = str(uuid4())
    _mock_user_auth_client(monkeypatch, user_id=caregiver_id, role="caregiver")

    resp_hist = client.get(
        "/api/v1/sensors/readings",
        headers={"Authorization": "Bearer caregiver-jwt"},
    )
    resp_latest = client.get(
        "/api/v1/sensors/latest",
        headers={"Authorization": "Bearer caregiver-jwt"},
    )
    resp_device = client.post(
        "/api/v1/sensors/devices",
        headers={"Authorization": "Bearer caregiver-jwt"},
        json={"device_name": "ESP32", "device_identifier": "esp32-cg-1"},
    )
    assert resp_hist.status_code == 403
    assert resp_latest.status_code == 403
    assert resp_device.status_code == 403


def test_device_registration_hashes_secret_and_never_exposes_hash(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    patient_id = str(uuid4())
    device_id = str(uuid4())
    now_iso = datetime.now(timezone.utc).isoformat()
    captured_insert: dict = {}

    devices_query = MagicMock()

    def capture_insert(payload: dict) -> MagicMock:
        captured_insert.update(payload)
        result = MagicMock()
        result.execute.return_value = SimpleNamespace(
            data=[
                {
                    "id": device_id,
                    "patient_id": patient_id,
                    "device_name": payload["device_name"],
                    "device_identifier": payload["device_identifier"],
                    "device_secret_hash": payload["device_secret_hash"],
                    "is_active": True,
                    "created_at": now_iso,
                    "updated_at": now_iso,
                }
            ]
        )
        return result

    devices_query.insert.side_effect = capture_insert

    user_client = MagicMock()
    user_client.table.return_value = devices_query
    _mock_user_auth_client(monkeypatch, user_id=patient_id, role="patient", table_client=user_client)

    client = TestClient(app)
    response = client.post(
        "/api/v1/sensors/devices",
        headers={"Authorization": "Bearer valid-patient-jwt"},
        json={"device_name": "Bedroom ESP32", "device_identifier": "esp32-bedroom-01"},
    )

    assert response.status_code == 201
    body = response.json()
    assert "device_secret" in body and len(body["device_secret"]) >= 20
    assert "device_secret_hash" not in body
    assert captured_insert["device_secret_hash"] == security.hash_device_secret(body["device_secret"])
    assert captured_insert["patient_id"] == patient_id


def test_sensor_reading_recorded_at_accepts_slight_future_skew_and_historical() -> None:
    now_utc = datetime.now(timezone.utc)

    within_skew = SensorReadingCreate(
        heart_rate=75.0,
        recorded_at=now_utc + timedelta(minutes=5),
    )
    assert within_skew.recorded_at.tzinfo is not None

    historical = SensorReadingCreate(
        heart_rate=72.0,
        recorded_at=now_utc - timedelta(days=7),
    )
    assert historical.recorded_at < now_utc


def test_sensor_reading_recorded_at_rejects_more_than_10_minutes_in_future() -> None:
    far_future = datetime.now(timezone.utc) + timedelta(minutes=15)

    with pytest.raises(ValidationError, match="10 minutes"):
        SensorReadingCreate(heart_rate=80.0, recorded_at=far_future)


def test_sensor_reading_recorded_at_normalizes_naive_datetime_to_utc() -> None:
    naive_past = (datetime.now(timezone.utc) - timedelta(hours=1)).replace(tzinfo=None)

    reading = SensorReadingCreate(heart_rate=76.0, recorded_at=naive_past)

    assert reading.recorded_at.tzinfo == timezone.utc
