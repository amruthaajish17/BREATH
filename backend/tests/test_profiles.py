"""Tests for Option B user profile provisioning and authentication refactoring."""

from datetime import datetime, timezone
from pathlib import Path
import sys
from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import uuid4

from fastapi.testclient import TestClient
import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.api import profiles as profiles_api  # noqa: E402
from app.core import security  # noqa: E402
from app.db.supabase import require_supabase_client  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(autouse=True)
def reset_dependency_overrides() -> None:
    yield
    app.dependency_overrides.clear()


def _make_profile_row(
    user_id: str,
    full_name: str = "Anjali Test",
    email: str = "anjali@example.com",
    role: str = "patient",
) -> dict:
    now_iso = datetime.now(timezone.utc).isoformat()
    return {
        "id": user_id,
        "full_name": full_name,
        "email": email,
        "role": role,
        "created_at": now_iso,
        "updated_at": now_iso,
    }


def _mock_auth_and_profile_table(
    monkeypatch: pytest.MonkeyPatch,
    user_id: str,
    email: str = "anjali@example.com",
    existing_rows: list[dict] | None = None,
    inserted_row: dict | None = None,
    updated_row: dict | None = None,
) -> tuple[MagicMock, MagicMock]:
    anon_client = MagicMock()
    anon_client.auth.get_user.return_value = SimpleNamespace(
        user=SimpleNamespace(id=user_id, email=email)
    )
    app.dependency_overrides[require_supabase_client] = lambda: anon_client

    profiles_table = MagicMock()

    select_chain = MagicMock()
    select_chain.eq.return_value = select_chain
    select_chain.limit.return_value = select_chain
    select_chain.execute.return_value = SimpleNamespace(data=existing_rows or [])
    profiles_table.select.return_value = select_chain

    insert_chain = MagicMock()
    insert_chain.execute.return_value = SimpleNamespace(
        data=[inserted_row] if inserted_row else []
    )
    profiles_table.insert.return_value = insert_chain

    update_chain = MagicMock()
    update_chain.eq.return_value = update_chain
    update_chain.execute.return_value = SimpleNamespace(
        data=[updated_row] if updated_row else []
    )
    profiles_table.update.return_value = update_chain

    user_client = MagicMock()
    user_client.table.return_value = profiles_table

    monkeypatch.setattr(security, "create_user_supabase_client", lambda token: user_client)
    monkeypatch.setattr(profiles_api, "create_user_supabase_client", lambda token: user_client)
    return anon_client, profiles_table


def test_missing_or_invalid_token_returns_401() -> None:
    anon_client = MagicMock()
    anon_client.auth.get_user.side_effect = ValueError("Invalid JWT")
    app.dependency_overrides[require_supabase_client] = lambda: anon_client

    client = TestClient(app)

    # Missing token
    assert client.post("/api/v1/profiles/me", json={"full_name": "Test"}).status_code == 401
    assert client.get("/api/v1/profiles/me").status_code == 401
    assert client.patch("/api/v1/profiles/me", json={"full_name": "Test"}).status_code == 401

    # Invalid token
    headers = {"Authorization": "Bearer bad-token"}
    assert client.post("/api/v1/profiles/me", headers=headers, json={"full_name": "Test"}).status_code == 401
    assert client.get("/api/v1/profiles/me", headers=headers).status_code == 401
    assert client.patch("/api/v1/profiles/me", headers=headers, json={"full_name": "Test"}).status_code == 401


def test_get_current_user_returns_403_when_profile_missing(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    user_id = str(uuid4())
    _mock_auth_and_profile_table(monkeypatch, user_id=user_id, existing_rows=[])

    client = TestClient(app)
    response = client.get(
        "/api/v1/profiles/me",
        headers={"Authorization": "Bearer valid-jwt-no-profile"},
    )
    assert response.status_code == 403
    assert "profile does not exist" in response.json()["detail"].lower()


def test_patient_profile_creation_succeeds(monkeypatch: pytest.MonkeyPatch) -> None:
    user_id = str(uuid4())
    verified_email = "patient@example.com"
    created_row = _make_profile_row(
        user_id=user_id,
        full_name="Asha Nair",
        email=verified_email,
        role="patient",
    )
    _, profiles_table = _mock_auth_and_profile_table(
        monkeypatch,
        user_id=user_id,
        email=verified_email,
        existing_rows=[],
        inserted_row=created_row,
    )

    client = TestClient(app)
    response = client.post(
        "/api/v1/profiles/me",
        headers={"Authorization": "Bearer valid-patient-jwt"},
        json={"full_name": "  Asha Nair  ", "role": "patient"},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["created"] is True
    assert body["profile"]["id"] == user_id
    assert body["profile"]["email"] == verified_email
    assert body["profile"]["full_name"] == "Asha Nair"
    assert body["profile"]["role"] == "patient"

    profiles_table.insert.assert_called_once_with(
        {
            "id": user_id,
            "full_name": "Asha Nair",
            "email": verified_email,
            "role": "patient",
        }
    )


def test_caregiver_profile_creation_succeeds(monkeypatch: pytest.MonkeyPatch) -> None:
    user_id = str(uuid4())
    verified_email = "caregiver@example.com"
    created_row = _make_profile_row(
        user_id=user_id,
        full_name="Meera Menon",
        email=verified_email,
        role="caregiver",
    )
    _, profiles_table = _mock_auth_and_profile_table(
        monkeypatch,
        user_id=user_id,
        email=verified_email,
        existing_rows=[],
        inserted_row=created_row,
    )

    client = TestClient(app)
    response = client.post(
        "/api/v1/profiles/me",
        headers={"Authorization": "Bearer valid-caregiver-jwt"},
        json={"full_name": "Meera Menon", "role": "caregiver"},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["created"] is True
    assert body["profile"]["role"] == "caregiver"
    profiles_table.insert.assert_called_once()


@pytest.mark.parametrize("disallowed_role", ["admin", "doctor", "superuser"])
def test_admin_and_unsupported_roles_are_rejected(
    monkeypatch: pytest.MonkeyPatch,
    disallowed_role: str,
) -> None:
    user_id = str(uuid4())
    _mock_auth_and_profile_table(monkeypatch, user_id=user_id)

    client = TestClient(app)
    response = client.post(
        "/api/v1/profiles/me",
        headers={"Authorization": "Bearer valid-jwt"},
        json={"full_name": "Test User", "role": disallowed_role},
    )

    assert response.status_code == 422


def test_client_cannot_override_verified_email_or_user_id(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    user_id = str(uuid4())
    _mock_auth_and_profile_table(monkeypatch, user_id=user_id)

    client = TestClient(app)
    headers = {"Authorization": "Bearer valid-jwt"}

    resp_with_email = client.post(
        "/api/v1/profiles/me",
        headers=headers,
        json={"full_name": "Test User", "email": "spoofed@evil.com", "role": "patient"},
    )
    resp_with_id = client.post(
        "/api/v1/profiles/me",
        headers=headers,
        json={"id": str(uuid4()), "full_name": "Test User", "role": "patient"},
    )

    assert resp_with_email.status_code == 422
    assert resp_with_id.status_code == 422


def test_repeated_profile_creation_does_not_duplicate_or_overwrite(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    user_id = str(uuid4())
    existing_row = _make_profile_row(
        user_id=user_id,
        full_name="Original Name",
        email="anjali@example.com",
        role="patient",
    )
    _, profiles_table = _mock_auth_and_profile_table(
        monkeypatch,
        user_id=user_id,
        email="anjali@example.com",
        existing_rows=[existing_row],
    )

    client = TestClient(app)
    response = client.post(
        "/api/v1/profiles/me",
        headers={"Authorization": "Bearer valid-jwt"},
        json={"full_name": "Attempted Overwrite", "role": "caregiver"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["created"] is False
    assert body["profile"]["full_name"] == "Original Name"
    assert body["profile"]["role"] == "patient"
    profiles_table.insert.assert_not_called()
    profiles_table.update.assert_not_called()


def test_get_my_profile_retrieves_authenticated_profile(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    user_id = str(uuid4())
    existing_row = _make_profile_row(
        user_id=user_id,
        full_name="Anjali K",
        email="anjali@example.com",
        role="patient",
    )
    _mock_auth_and_profile_table(
        monkeypatch,
        user_id=user_id,
        email="anjali@example.com",
        existing_rows=[existing_row],
    )

    client = TestClient(app)
    response = client.get(
        "/api/v1/profiles/me",
        headers={"Authorization": "Bearer valid-jwt"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == user_id
    assert body["full_name"] == "Anjali K"
    assert body["role"] == "patient"


def test_patch_my_profile_updates_full_name_and_blocks_role_change(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    user_id = str(uuid4())
    existing_row = _make_profile_row(
        user_id=user_id,
        full_name="Old Name",
        email="anjali@example.com",
        role="patient",
    )
    updated_row = _make_profile_row(
        user_id=user_id,
        full_name="New Name",
        email="anjali@example.com",
        role="patient",
    )
    _, profiles_table = _mock_auth_and_profile_table(
        monkeypatch,
        user_id=user_id,
        email="anjali@example.com",
        existing_rows=[existing_row],
        updated_row=updated_row,
    )

    client = TestClient(app)
    headers = {"Authorization": "Bearer valid-jwt"}

    resp_ok = client.patch(
        "/api/v1/profiles/me",
        headers=headers,
        json={"full_name": "  New Name  "},
    )
    assert resp_ok.status_code == 200
    assert resp_ok.json()["full_name"] == "New Name"
    profiles_table.update.assert_called_once_with({"full_name": "New Name"})

    resp_role_change = client.patch(
        "/api/v1/profiles/me",
        headers=headers,
        json={"full_name": "New Name", "role": "admin"},
    )
    assert resp_role_change.status_code == 422
