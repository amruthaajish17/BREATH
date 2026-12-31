"""Route-level FastAPI TestClient tests for baseline, caregivers, analytics, and CSV reports."""

from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import uuid4

from fastapi.testclient import TestClient
import pytest

from app.api import caregivers as caregivers_api
from app.api import patient_data as patient_data_api
from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_patient, get_current_user
from app.main import app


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


def _make_reading_row(patient_id: str, heart_rate: float = 82.0, row_id: str | None = None) -> dict:
    now_iso = datetime.now(timezone.utc).isoformat()
    return {
        "id": row_id or str(uuid4()),
        "device_id": str(uuid4()),
        "patient_id": patient_id,
        "heart_rate": heart_rate,
        "spo2": 98.0,
        "body_temperature": 36.7,
        "room_temperature": 24.5,
        "humidity": 52.0,
        "air_quality": 110.0,
        "recorded_at": now_iso,
        "received_at": now_iso,
        "created_at": now_iso,
    }


# ----------------------------------------------------------------------------
# Patient baseline routes
# ----------------------------------------------------------------------------
def test_patient_baseline_get_and_put_routes(monkeypatch: pytest.MonkeyPatch) -> None:
    patient = _make_user("patient")
    app.dependency_overrides[get_current_patient] = lambda: patient

    now_iso = datetime.now(timezone.utc).isoformat()
    baseline_row = {
        "user_id": str(patient.id),
        "date_of_birth": "1999-05-10",
        "asthma_severity": "moderate",
        "height": 170.0,
        "personal_best_pef": 460.0,
        "created_at": now_iso,
        "updated_at": now_iso,
    }

    mock_repo = MagicMock()
    mock_repo.get_patient_profile.return_value = baseline_row
    mock_repo.upsert_patient_profile.return_value = baseline_row
    monkeypatch.setattr(patient_data_api, "create_user_supabase_client", lambda token: MagicMock())
    monkeypatch.setattr(patient_data_api, "ProfileRepository", lambda client: mock_repo)

    client = TestClient(app)

    resp_get = client.get("/api/v1/patients/me/baseline")
    assert resp_get.status_code == 200
    assert resp_get.json()["personal_best_pef"] == 460.0

    resp_put = client.put(
        "/api/v1/patients/me/baseline",
        json={"asthma_severity": "moderate", "personal_best_pef": 460.0},
    )
    assert resp_put.status_code == 200

    # Missing baseline returns 404
    mock_repo.get_patient_profile.return_value = None
    assert client.get("/api/v1/patients/me/baseline").status_code == 404

    # Invalid bounds return 422
    assert client.put("/api/v1/patients/me/baseline", json={"height": -5}).status_code == 422


def test_caregiver_cannot_access_patient_baseline_routes() -> None:
    caregiver = _make_user("caregiver")
    app.dependency_overrides[get_current_user] = lambda: caregiver

    client = TestClient(app)
    assert client.get("/api/v1/patients/me/baseline").status_code == 403
    assert client.put("/api/v1/patients/me/baseline", json={"height": 170}).status_code == 403


# ----------------------------------------------------------------------------
# Caregiver link routes
# ----------------------------------------------------------------------------
def test_caregiver_link_routes_lifecycle(monkeypatch: pytest.MonkeyPatch) -> None:
    caregiver = _make_user("caregiver")
    patient = _make_user("patient")
    admin = _make_user("admin")
    link_id = uuid4()
    now_iso = datetime.now(timezone.utc).isoformat()
    link_row = {
        "id": str(link_id),
        "patient_id": str(patient.id),
        "caregiver_id": str(caregiver.id),
        "receive_alerts": True,
        "view_health_data": False,
        "status": "pending",
        "created_at": now_iso,
        "updated_at": now_iso,
    }

    mock_repo = MagicMock()
    mock_repo.create_request.return_value = link_row
    mock_repo.list_for_caregiver.return_value = [link_row]
    mock_repo.list_for_patient.return_value = [link_row]
    mock_repo.list_all.return_value = [link_row]
    mock_repo.update_for_patient.return_value = {
        **link_row,
        "status": "approved",
        "view_health_data": True,
    }
    mock_repo.delete_link.return_value = True

    monkeypatch.setattr(caregivers_api, "create_user_supabase_client", lambda token: MagicMock())
    monkeypatch.setattr(caregivers_api, "CaregiverRepository", lambda client: mock_repo)

    client = TestClient(app)

    # Caregiver requests link
    app.dependency_overrides[get_current_user] = lambda: caregiver
    resp_create = client.post(
        "/api/v1/caregivers/links",
        json={"patient_id": str(patient.id), "caregiver_id": str(caregiver.id)},
    )
    assert resp_create.status_code == 201
    assert resp_create.json()["status"] == "pending"

    # Caregiver cannot approve own link
    assert (
        client.patch(
            f"/api/v1/caregivers/links/{link_id}",
            json={"status": "approved"},
        ).status_code
        == 403
    )

    # Admin list_links calls list_all, not list_for_caregiver
    app.dependency_overrides[get_current_user] = lambda: admin
    resp_admin = client.get("/api/v1/caregivers/links")
    assert resp_admin.status_code == 200
    mock_repo.list_all.assert_called_once()

    # Patient approves link and deletes link
    app.dependency_overrides[get_current_user] = lambda: patient
    resp_patch = client.patch(
        f"/api/v1/caregivers/links/{link_id}",
        json={"status": "approved", "view_health_data": True},
    )
    assert resp_patch.status_code == 200
    assert resp_patch.json()["view_health_data"] is True

    resp_del = client.delete(f"/api/v1/caregivers/links/{link_id}")
    assert resp_del.status_code == 204


# ----------------------------------------------------------------------------
# Analytics & CSV report routes + explicit authorization + row limits
# ----------------------------------------------------------------------------
def test_analytics_and_csv_authorization_and_sanitization(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    patient_id = uuid4()
    owning_patient = _make_user("patient", user_id=patient_id)
    other_patient = _make_user("patient")
    caregiver = _make_user("caregiver")
    admin = _make_user("admin")

    reading = _make_reading_row(str(patient_id), heart_rate=86.0, row_id="=CMD()")
    mock_sensor_repo = MagicMock()
    mock_sensor_repo.get_readings_for_patient.return_value = ([reading], 1)

    mock_cg_repo = MagicMock()
    mock_cg_repo.has_approved_health_access.return_value = False

    monkeypatch.setattr(patient_data_api, "create_user_supabase_client", lambda token: MagicMock())
    monkeypatch.setattr(patient_data_api, "SensorRepository", lambda client: mock_sensor_repo)
    monkeypatch.setattr(patient_data_api, "CaregiverRepository", lambda client: mock_cg_repo)

    client = TestClient(app)

    # Another patient is blocked with 403
    app.dependency_overrides[get_current_user] = lambda: other_patient
    assert client.get(f"/api/v1/analytics/{patient_id}").status_code == 403
    assert client.get(f"/api/v1/reports/{patient_id}/readings.csv").status_code == 403

    # Unapproved caregiver is blocked with 403
    app.dependency_overrides[get_current_user] = lambda: caregiver
    assert client.get(f"/api/v1/analytics/{patient_id}").status_code == 403
    assert client.get(f"/api/v1/reports/{patient_id}/readings.csv").status_code == 403

    # Approved caregiver with view_health_data = True is allowed
    mock_cg_repo.has_approved_health_access.return_value = True
    resp_cg = client.get(f"/api/v1/analytics/{patient_id}")
    assert resp_cg.status_code == 200
    assert resp_cg.json()["total_readings"] == 1

    # Owning patient can download CSV with formula neutralization
    app.dependency_overrides[get_current_user] = lambda: owning_patient
    resp_csv = client.get(f"/api/v1/reports/{patient_id}/readings.csv")
    assert resp_csv.status_code == 200
    assert resp_csv.headers["content-type"].startswith("text/csv")
    assert "attachment; filename=breath-readings-" in resp_csv.headers["content-disposition"]
    assert "'=CMD()" in resp_csv.text

    # Admin is allowed
    app.dependency_overrides[get_current_user] = lambda: admin
    assert client.get(f"/api/v1/analytics/{patient_id}").status_code == 200

    # Invalid date range returns 422
    resp_bad_dates = client.get(
        f"/api/v1/analytics/{patient_id}",
        params={"start_date": "2026-12-18T00:00:00Z", "end_date": "2026-12-01T00:00:00Z"},
    )
    assert resp_bad_dates.status_code == 422


def test_analytics_and_csv_enforce_configurable_max_export_rows(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    patient_id = uuid4()
    owning_patient = _make_user("patient", user_id=patient_id)
    app.dependency_overrides[get_current_user] = lambda: owning_patient
    app.dependency_overrides[get_settings] = lambda: Settings(_env_file=None, max_export_rows=5)

    mock_sensor_repo = MagicMock()
    mock_sensor_repo.get_readings_for_patient.return_value = ([_make_reading_row(str(patient_id))], 12)

    monkeypatch.setattr(patient_data_api, "create_user_supabase_client", lambda token: MagicMock())
    monkeypatch.setattr(patient_data_api, "SensorRepository", lambda client: mock_sensor_repo)
    monkeypatch.setattr(patient_data_api, "CaregiverRepository", lambda client: MagicMock())

    client = TestClient(app)
    resp_analytics = client.get(f"/api/v1/analytics/{patient_id}")
    resp_csv = client.get(f"/api/v1/reports/{patient_id}/readings.csv")

    assert resp_analytics.status_code == 422
    assert "5 rows" in resp_analytics.json()["detail"]
    assert resp_csv.status_code == 422
