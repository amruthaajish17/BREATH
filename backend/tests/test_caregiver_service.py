from datetime import datetime, timezone
from uuid import uuid4
import pytest
from fastapi import HTTPException
from app.core.security import AuthenticatedUser
from app.schemas.profile import CaregiverPatientLinkCreate, CaregiverPatientLinkUpdate
from app.services.caregiver_service import CaregiverService

NOW = datetime.now(timezone.utc)

def user(role):
    return AuthenticatedUser(id=uuid4(), email="user@example.com", role=role, access_token="test-token")

def link(patient_id, caregiver_id):
    return {
        "id": uuid4(), "patient_id": patient_id, "caregiver_id": caregiver_id,
        "receive_alerts": True, "view_health_data": False, "status": "pending",
        "created_at": NOW, "updated_at": NOW,
    }

class FakeRepo:
    def __init__(self):
        self.created = None
        self.updated = None
        self.deleted = False
        self.listed_role = None
    def create_request(self, patient_id, caregiver_id):
        self.created = (patient_id, caregiver_id); return link(patient_id, caregiver_id)
    def list_for_patient(self, patient_id):
        self.listed_role = "patient"; return []
    def list_for_caregiver(self, caregiver_id):
        self.listed_role = "caregiver"; return []
    def list_all(self):
        self.listed_role = "admin"; return []
    def update_for_patient(self, link_id, updates):
        self.updated = updates
        row = link(uuid4(), uuid4()); row.update(updates); return row
    def delete_link(self, link_id): self.deleted = True; return True

def test_caregiver_can_only_request_link_for_self():
    caregiver = user("caregiver"); patient_id = uuid4(); repo = FakeRepo()
    result = CaregiverService(repo).request_link(caregiver, CaregiverPatientLinkCreate(patient_id=patient_id, caregiver_id=caregiver.id, view_health_data=True))
    assert result.status == "pending"
    assert result.view_health_data is False
    assert repo.created == (patient_id, caregiver.id)

def test_patient_cannot_create_caregiver_request():
    patient = user("patient"); repo = FakeRepo()
    with pytest.raises(HTTPException) as exc:
        CaregiverService(repo).request_link(patient, CaregiverPatientLinkCreate(patient_id=patient.id, caregiver_id=uuid4()))
    assert exc.value.status_code == 403

def test_only_patient_can_update_link_permissions():
    caregiver = user("caregiver"); repo = FakeRepo()
    with pytest.raises(HTTPException) as exc:
        CaregiverService(repo).update_link(caregiver, uuid4(), CaregiverPatientLinkUpdate(view_health_data=True))
    assert exc.value.status_code == 403

def test_patient_can_approve_and_grant_access():
    patient = user("patient"); repo = FakeRepo()
    result = CaregiverService(repo).update_link(patient, uuid4(), CaregiverPatientLinkUpdate(status="approved", view_health_data=True))
    assert result.status == "approved"
    assert repo.updated == {"status": "approved", "view_health_data": True}


def test_list_links_routes_admin_to_list_all_not_caregiver():
    admin = user("admin")
    repo = FakeRepo()
    CaregiverService(repo).list_links(admin)
    assert repo.listed_role == "admin"

    patient = user("patient")
    CaregiverService(patient_repo := FakeRepo()).list_links(patient)
    assert patient_repo.listed_role == "patient"

    caregiver = user("caregiver")
    CaregiverService(cg_repo := FakeRepo()).list_links(caregiver)
    assert cg_repo.listed_role == "caregiver"
