"""Tests for Phase 5 alert evaluation, cooldown deduplication, notifications, and routes."""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
import threading
from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import uuid4

from fastapi.testclient import TestClient
import pytest

from app.api import alerts as alerts_api
from app.core import security
from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedDevice, AuthenticatedUser, get_current_user
from app.db.supabase import require_supabase_client
from app.main import app
from app.services.alert_service import AlertService, threshold_breached
from app.services.notification_service import (
    EmailNotificationProvider,
    NotificationService,
    PushNotificationProvider,
)

BACKEND_DIR = Path(__file__).resolve().parents[1]
MIGRATION_003_PATH = BACKEND_DIR / "supabase" / "migrations" / "003_phase5_alerts_tables.sql"


@pytest.fixture(autouse=True)
def reset_overrides() -> None:
    yield
    app.dependency_overrides.clear()


def _make_user(role: str, user_id=None) -> AuthenticatedUser:
    return AuthenticatedUser(
        id=user_id or uuid4(),
        email=f"{role}@example.com",
        role=role,
        access_token="mock-jwt",
    )


def _make_device(patient_id=None) -> AuthenticatedDevice:
    return AuthenticatedDevice(
        id=uuid4(),
        patient_id=patient_id or uuid4(),
        device_name="ESP32 Wearable 1",
        device_identifier="esp32-alert-01",
        is_active=True,
        secret_hash="a" * 64,
    )


def _make_alert_row(patient_id: str, status: str = "open", alert_id: str | None = None) -> dict:
    now_iso = datetime.now(timezone.utc).isoformat()
    return {
        "id": alert_id or str(uuid4()),
        "patient_id": patient_id,
        "reading_id": str(uuid4()),
        "rule_key": "spo2_low",
        "metric": "spo2",
        "observed_value": 89.0,
        "threshold_value": 92.0,
        "severity": "high",
        "status": status,
        "message": "spo2 reading (89.00) breached configured threshold (lt 92.00).",
        "acknowledged_by": None,
        "acknowledged_at": None,
        "triggered_at": now_iso,
        "created_at": now_iso,
        "updated_at": now_iso,
    }


# ----------------------------------------------------------------------------
# Migration 003 verification
# ----------------------------------------------------------------------------
def test_migration_003_defines_alert_tables_rls_and_rpcs() -> None:
    assert MIGRATION_003_PATH.exists()
    sql = MIGRATION_003_PATH.read_text(encoding="utf-8")

    assert "CREATE TABLE IF NOT EXISTS public.patient_alert_thresholds" in sql
    assert "CREATE TABLE IF NOT EXISTS public.alerts" in sql
    assert "CREATE TABLE IF NOT EXISTS public.alert_notifications" in sql
    assert "clinician_approved BOOLEAN NOT NULL DEFAULT FALSE" in sql
    assert "ALTER TABLE public.patient_alert_thresholds ENABLE ROW LEVEL SECURITY;" in sql
    assert "ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;" in sql
    assert "ALTER TABLE public.alert_notifications ENABLE ROW LEVEL SECURITY;" in sql
    assert "public.can_caregiver_receive_alerts" in sql
    assert "l.receive_alerts = TRUE" in sql
    assert "public.get_active_alert_thresholds_for_device" in sql
    assert "public.create_sensor_alert" in sql
    assert "public.acknowledge_alert" in sql
    assert "pg_advisory_xact_lock" in sql
    assert "DROP POLICY IF EXISTS \"alerts_update_patient_or_caregiver\" ON public.alerts;" in sql
    assert "CREATE POLICY \"alerts_update_patient_or_caregiver\"" not in sql
    assert "Reading does not belong to device patient or authenticated device" in sql
    assert "r.device_id = v_device.id" in sql
    assert "Recipient role does not match profile role" in sql
    assert "Caregiver is not approved for alerts" in sql


# ----------------------------------------------------------------------------
# Alert evaluation logic
# ----------------------------------------------------------------------------
def test_threshold_breached_operators() -> None:
    assert threshold_breached(89.0, "lt", 92.0) is True
    assert threshold_breached(92.0, "lt", 92.0) is False
    assert threshold_breached(92.0, "lte", 92.0) is True
    assert threshold_breached(130.0, "gt", 120.0) is True
    assert threshold_breached(120.0, "gte", 120.0) is True


def test_alert_evaluation_skipped_when_disabled() -> None:
    repo = MagicMock()
    settings = Settings(_env_file=None, alert_evaluation_enabled=False)
    service = AlertService(repository=repo, settings=settings)

    summary = service.evaluate_reading_for_device(
        device=_make_device(),
        reading_row={"id": str(uuid4()), "spo2": 85.0},
    )

    assert summary.evaluated is False
    assert summary.alerts_created == 0
    repo.get_active_thresholds_for_device.assert_not_called()


def test_alert_evaluation_generates_no_alerts_without_configured_thresholds() -> None:
    repo = MagicMock()
    repo.get_active_thresholds_for_device.return_value = []
    settings = Settings(_env_file=None, alert_evaluation_enabled=True)
    service = AlertService(repository=repo, settings=settings)

    summary = service.evaluate_reading_for_device(
        device=_make_device(),
        reading_row={"id": str(uuid4()), "spo2": 85.0, "heart_rate": 160.0},
    )

    assert summary.evaluated is True
    assert summary.alerts_created == 0
    repo.create_sensor_alert.assert_not_called()


def test_alert_evaluation_creates_alert_and_records_unconfigured_providers() -> None:
    patient_id = uuid4()
    caregiver_id = uuid4()
    device = _make_device(patient_id=patient_id)
    alert_row = _make_alert_row(str(patient_id))

    repo = MagicMock()
    repo.get_active_thresholds_for_device.return_value = [
        {
            "rule_key": "spo2_low",
            "metric": "spo2",
            "operator": "lt",
            "threshold_value": 92.0,
            "severity": "high",
            "cooldown_seconds": 900,
            "is_active": True,
            "clinician_approved": True,
        }
    ]
    repo.create_sensor_alert.return_value = alert_row
    repo.get_alert_recipients_for_device.return_value = [
        {
            "recipient_id": str(patient_id),
            "email": "patient@example.com",
            "full_name": "Patient",
            "recipient_role": "patient",
        },
        {
            "recipient_id": str(caregiver_id),
            "email": "caregiver@example.com",
            "full_name": "Caregiver",
            "recipient_role": "caregiver",
        },
    ]

    settings = Settings(_env_file=None, alert_evaluation_enabled=True)
    service = AlertService(repository=repo, settings=settings)

    summary = service.evaluate_reading_for_device(
        device=device,
        reading_row={"id": str(uuid4()), "spo2": 89.0},
    )

    assert summary.evaluated is True
    assert summary.alerts_created == 1
    assert summary.suppressed_by_cooldown == 0
    # 2 recipients * 2 channels (email + push) = 4 recorded audit entries
    assert summary.notifications_recorded == 4
    assert repo.record_notification.call_count == 4
    for call in repo.record_notification.call_args_list:
        assert call.kwargs["delivery_status"] == "skipped_unconfigured"


def test_duplicate_alert_suppressed_during_cooldown() -> None:
    device = _make_device()
    repo = MagicMock()
    repo.get_active_thresholds_for_device.return_value = [
        {
            "rule_key": "spo2_low",
            "metric": "spo2",
            "operator": "lt",
            "threshold_value": 92.0,
            "severity": "high",
            "cooldown_seconds": 900,
            "is_active": True,
            "clinician_approved": True,
        }
    ]
    # Cooldown RPC returns None when an alert was already triggered within cooldown_seconds
    repo.create_sensor_alert.return_value = None

    settings = Settings(_env_file=None, alert_evaluation_enabled=True)
    service = AlertService(repository=repo, settings=settings)

    summary = service.evaluate_reading_for_device(
        device=device,
        reading_row={"id": str(uuid4()), "spo2": 88.0},
    )

    assert summary.alerts_created == 0
    assert summary.suppressed_by_cooldown == 1
    assert summary.notifications_recorded == 0
    repo.get_alert_recipients_for_device.assert_not_called()
    repo.record_notification.assert_not_called()


# ----------------------------------------------------------------------------
# Notification providers
# ----------------------------------------------------------------------------
def test_notification_providers_do_not_pretend_delivery_when_unconfigured() -> None:
    settings = Settings(_env_file=None)
    email_res = EmailNotificationProvider(settings).send(
        {"recipient_id": str(uuid4()), "email": "a@b.com"},
        {"id": str(uuid4()), "patient_id": str(uuid4()), "severity": "high", "metric": "spo2"},
    )
    push_res = PushNotificationProvider(settings).send(
        {"recipient_id": str(uuid4())},
        {"id": str(uuid4()), "patient_id": str(uuid4()), "severity": "high", "metric": "spo2"},
    )

    assert email_res.delivery_status == "skipped_unconfigured"
    assert push_res.delivery_status == "skipped_unconfigured"


def test_push_provider_reports_sent_and_failed_responses(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = Settings(_env_file=None, push_webhook_url="https://push.example.com/hook")
    provider = PushNotificationProvider(settings)
    recipient = {"recipient_id": str(uuid4()), "recipient_role": "caregiver"}
    alert = {"id": str(uuid4()), "patient_id": str(uuid4()), "severity": "high", "metric": "spo2"}

    monkeypatch.setattr(
        "app.services.notification_service.httpx.post",
        lambda *args, **kwargs: SimpleNamespace(status_code=202),
    )
    assert provider.send(recipient, alert).delivery_status == "sent"

    monkeypatch.setattr(
        "app.services.notification_service.httpx.post",
        lambda *args, **kwargs: SimpleNamespace(status_code=500),
    )
    assert provider.send(recipient, alert).delivery_status == "failed"


# ----------------------------------------------------------------------------
# Sensor ingestion -> alert evaluation integration
# ----------------------------------------------------------------------------
def test_sensor_ingestion_triggers_alert_when_enabled() -> None:
    patient_id = str(uuid4())
    device_id = str(uuid4())
    raw_secret = "esp32-secret-value"
    now_iso = datetime.now(timezone.utc).isoformat()
    reading_row = {
        "id": str(uuid4()),
        "device_id": device_id,
        "patient_id": patient_id,
        "heart_rate": 84.0,
        "spo2": 88.0,
        "body_temperature": 36.8,
        "room_temperature": 25.0,
        "humidity": 50.0,
        "air_quality": 120.0,
        "recorded_at": now_iso,
        "received_at": now_iso,
        "created_at": now_iso,
    }
    alert_row = _make_alert_row(patient_id=patient_id)

    mock_supabase = MagicMock()

    def fake_rpc(fn_name: str, params: dict) -> MagicMock:
        call = MagicMock()
        if fn_name == "authenticate_sensor_device":
            call.execute.return_value = SimpleNamespace(
                data=[
                    {
                        "id": device_id,
                        "patient_id": patient_id,
                        "device_name": "ESP32",
                        "device_identifier": "esp32-alert-01",
                        "is_active": True,
                    }
                ]
            )
        elif fn_name == "ingest_sensor_reading":
            call.execute.return_value = SimpleNamespace(data=[reading_row])
        elif fn_name == "get_active_alert_thresholds_for_device":
            call.execute.return_value = SimpleNamespace(
                data=[
                    {
                        "rule_key": "spo2_low",
                        "metric": "spo2",
                        "operator": "lt",
                        "threshold_value": 92.0,
                        "severity": "high",
                        "cooldown_seconds": 900,
                        "is_active": True,
                        "clinician_approved": True,
                    }
                ]
            )
        elif fn_name == "create_sensor_alert":
            call.execute.return_value = SimpleNamespace(data=[alert_row])
        elif fn_name == "get_alert_recipients_for_device":
            call.execute.return_value = SimpleNamespace(
                data=[
                    {
                        "recipient_id": patient_id,
                        "email": "patient@example.com",
                        "full_name": "Patient",
                        "recipient_role": "patient",
                    }
                ]
            )
        elif fn_name == "record_alert_notification":
            call.execute.return_value = SimpleNamespace(data=[{"id": str(uuid4())}])
        else:
            raise AssertionError(f"Unexpected RPC: {fn_name}")
        return call

    mock_supabase.rpc.side_effect = fake_rpc
    app.dependency_overrides[require_supabase_client] = lambda: mock_supabase
    app.dependency_overrides[get_settings] = lambda: Settings(
        _env_file=None,
        alert_evaluation_enabled=True,
    )

    client = TestClient(app)
    resp = client.post(
        "/api/v1/sensors/readings",
        headers={"X-Device-ID": "esp32-alert-01", "X-Device-Secret": raw_secret},
        json={"spo2": 88.0, "recorded_at": now_iso},
    )

    assert resp.status_code == 201
    assert resp.json()["alerts_triggered"] == 1


# ----------------------------------------------------------------------------
# Alert listing, acknowledgement, and authorization routes
# ----------------------------------------------------------------------------
def test_alert_routes_enforce_patient_and_caregiver_permissions(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    patient_id = uuid4()
    owning_patient = _make_user("patient", user_id=patient_id)
    other_patient = _make_user("patient")
    caregiver = _make_user("caregiver")
    admin = _make_user("admin")

    alert_id = uuid4()
    open_alert = _make_alert_row(str(patient_id), status="open", alert_id=str(alert_id))
    acked_alert = {**open_alert, "status": "acknowledged", "acknowledged_by": str(owning_patient.id)}

    mock_alert_repo = MagicMock()
    mock_alert_repo.list_alerts_for_patient.return_value = ([open_alert], 1)
    mock_alert_repo.get_alert_by_id.return_value = open_alert
    mock_alert_repo.acknowledge_alert.return_value = acked_alert
    mock_alert_repo.list_notifications_for_recipient.return_value = []

    mock_cg_repo = MagicMock()
    mock_cg_repo.has_approved_alert_access.return_value = False

    monkeypatch.setattr(alerts_api, "create_user_supabase_client", lambda token: MagicMock())
    monkeypatch.setattr(alerts_api, "AlertRepository", lambda client: mock_alert_repo)
    monkeypatch.setattr(alerts_api, "CaregiverRepository", lambda client: mock_cg_repo)

    client = TestClient(app)

    # Another patient cannot view or acknowledge
    app.dependency_overrides[get_current_user] = lambda: other_patient
    assert client.get(f"/api/v1/alerts?patient_id={patient_id}").status_code == 403
    assert client.post(f"/api/v1/alerts/{alert_id}/acknowledge").status_code == 403

    # Unapproved / receive_alerts=False caregiver cannot view or acknowledge
    app.dependency_overrides[get_current_user] = lambda: caregiver
    assert client.get(f"/api/v1/alerts?patient_id={patient_id}").status_code == 403
    assert client.post(f"/api/v1/alerts/{alert_id}/acknowledge").status_code == 403

    # Approved caregiver with receive_alerts=True can view alerts
    mock_cg_repo.has_approved_alert_access.return_value = True
    resp_cg = client.get(f"/api/v1/alerts?patient_id={patient_id}")
    assert resp_cg.status_code == 200
    assert resp_cg.json()["total"] == 1

    # Owning patient can list and acknowledge
    app.dependency_overrides[get_current_user] = lambda: owning_patient
    resp_list = client.get("/api/v1/alerts")
    assert resp_list.status_code == 200
    assert resp_list.json()["items"][0]["status"] == "open"

    resp_ack = client.post(f"/api/v1/alerts/{alert_id}/acknowledge")
    assert resp_ack.status_code == 200
    assert resp_ack.json()["status"] == "acknowledged"

    # Admin can view patient alerts
    app.dependency_overrides[get_current_user] = lambda: admin
    assert client.get(f"/api/v1/alerts?patient_id={patient_id}").status_code == 200

    # Notification audit list endpoint
    resp_notif = client.get("/api/v1/alerts/notifications/me")
    assert resp_notif.status_code == 200
    assert resp_notif.json() == []


def test_caregiver_cannot_modify_other_alert_fields_on_acknowledge(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    patient_id = uuid4()
    caregiver = _make_user("caregiver")
    alert_id = uuid4()
    open_alert = _make_alert_row(str(patient_id), status="open", alert_id=str(alert_id))

    mock_alert_repo = MagicMock()
    mock_alert_repo.get_alert_by_id.return_value = open_alert
    mock_cg_repo = MagicMock()
    mock_cg_repo.has_approved_alert_access.return_value = True

    monkeypatch.setattr(alerts_api, "create_user_supabase_client", lambda token: MagicMock())
    monkeypatch.setattr(alerts_api, "AlertRepository", lambda client: mock_alert_repo)
    monkeypatch.setattr(alerts_api, "CaregiverRepository", lambda client: mock_cg_repo)

    client = TestClient(app)
    app.dependency_overrides[get_current_user] = lambda: caregiver

    # Attempting to pass severity, threshold_value, or message is rejected with 422
    resp = client.post(
        f"/api/v1/alerts/{alert_id}/acknowledge",
        json={"severity": "low", "message": "tampered", "threshold_value": 50.0},
    )
    assert resp.status_code == 422
    mock_alert_repo.acknowledge_alert.assert_not_called()


def test_unapproved_or_inactive_thresholds_do_not_generate_alerts() -> None:
    repo = MagicMock()
    repo.get_active_thresholds_for_device.return_value = [
        {
            "rule_key": "unapproved_rule",
            "metric": "spo2",
            "operator": "lt",
            "threshold_value": 95.0,
            "severity": "high",
            "is_active": True,
            "clinician_approved": False,
        },
        {
            "rule_key": "inactive_rule",
            "metric": "heart_rate",
            "operator": "gt",
            "threshold_value": 100.0,
            "severity": "medium",
            "is_active": False,
            "clinician_approved": True,
        },
    ]

    settings = Settings(_env_file=None, alert_evaluation_enabled=True)
    service = AlertService(repository=repo, settings=settings)
    summary = service.evaluate_reading_for_device(
        device=_make_device(),
        reading_row={"id": str(uuid4()), "spo2": 85.0, "heart_rate": 150.0},
    )

    assert summary.alerts_created == 0
    repo.create_sensor_alert.assert_not_called()


def test_concurrent_duplicate_alert_attempts_create_only_one_alert() -> None:
    patient_id = uuid4()
    device = _make_device(patient_id=patient_id)
    alert_row = _make_alert_row(str(patient_id))
    lock = threading.Lock()
    state = {"created": False}

    repo = MagicMock()
    repo.get_active_thresholds_for_device.return_value = [
        {
            "rule_key": "spo2_low",
            "metric": "spo2",
            "operator": "lt",
            "threshold_value": 92.0,
            "severity": "high",
            "is_active": True,
            "clinician_approved": True,
        }
    ]

    def atomic_create_sensor_alert(**kwargs):
        with lock:
            if state["created"]:
                return None
            state["created"] = True
            return alert_row

    repo.create_sensor_alert.side_effect = atomic_create_sensor_alert
    repo.get_alert_recipients_for_device.return_value = [
        {
            "recipient_id": str(patient_id),
            "email": "patient@example.com",
            "full_name": "Patient",
            "recipient_role": "patient",
        }
    ]

    settings = Settings(_env_file=None, alert_evaluation_enabled=True)
    service = AlertService(repository=repo, settings=settings)

    def run_eval() -> int:
        summary = service.evaluate_reading_for_device(
            device=device,
            reading_row={"id": str(uuid4()), "spo2": 88.0},
        )
        return summary.alerts_created

    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(lambda _: run_eval(), range(4)))

    assert sum(results) == 1
    assert sorted(results) == [0, 0, 0, 1]
    assert repo.record_notification.call_count == 2


def test_rpc_rejects_unauthorized_reading_or_notification_recipient() -> None:
    from app.repositories.alert_repo import AlertRepository

    mock_client = MagicMock()
    mock_client.rpc.side_effect = RuntimeError("P0002: Reading does not belong to device patient")
    repo = AlertRepository(mock_client)

    with pytest.raises(RuntimeError, match="Reading does not belong to device patient"):
        repo.create_sensor_alert("esp32-01", "a" * 64, uuid4(), "spo2_low")

    # Reading belonging to the same patient but a different device is rejected
    mock_client.rpc.side_effect = RuntimeError(
        "P0002: Reading does not belong to device patient or authenticated device"
    )
    with pytest.raises(RuntimeError, match="authenticated device"):
        repo.create_sensor_alert("esp32-other", "b" * 64, uuid4(), "spo2_low")

    mock_client.rpc.side_effect = RuntimeError("P0005: Caregiver is not approved for alerts")
    with pytest.raises(RuntimeError, match="Caregiver is not approved for alerts"):
        repo.record_notification(
            device_identifier="esp32-01",
            device_secret_hash="a" * 64,
            alert_id=uuid4(),
            recipient_id=uuid4(),
            recipient_role="caregiver",
            channel="email",
            delivery_status="skipped_unconfigured",
        )

    mock_client.rpc.side_effect = RuntimeError("P0004: Recipient role does not match profile role")
    with pytest.raises(RuntimeError, match="Recipient role does not match profile role"):
        repo.record_notification(
            device_identifier="esp32-01",
            device_secret_hash="a" * 64,
            alert_id=uuid4(),
            recipient_id=uuid4(),
            recipient_role="patient",
            channel="push",
            delivery_status="skipped_unconfigured",
        )
