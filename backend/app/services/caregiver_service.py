"""Consent-aware caregiver workflow business logic."""
import logging
from uuid import UUID
from fastapi import HTTPException, status
from app.core.security import AuthenticatedUser
from app.repositories.caregiver_repo import CaregiverRepository
from app.schemas.profile import CaregiverPatientLinkCreate, CaregiverPatientLinkRead, CaregiverPatientLinkUpdate

logger = logging.getLogger("breath.backend.caregivers")

class CaregiverService:
    def __init__(self, repository: CaregiverRepository) -> None:
        self.repo = repository

    def request_link(self, user: AuthenticatedUser, payload: CaregiverPatientLinkCreate) -> CaregiverPatientLinkRead:
        if user.role != "caregiver":
            raise HTTPException(status_code=403, detail="Only caregivers can request a patient link.")
        if payload.caregiver_id != user.id:
            raise HTTPException(status_code=403, detail="caregiver_id must match the authenticated user.")
        try:
            row = self.repo.create_request(payload.patient_id, user.id)
        except Exception as exc:
            message = str(exc).lower()
            if "duplicate" in message or "unique" in message or "23505" in message:
                raise HTTPException(status_code=409, detail="A link request already exists for this patient.") from exc
            logger.warning("Caregiver link request failed (%s).", type(exc).__name__)
            raise HTTPException(status_code=400, detail="Unable to create caregiver link request. Check the patient ID.") from exc
        return CaregiverPatientLinkRead(**row)

    def list_links(self, user: AuthenticatedUser) -> list[CaregiverPatientLinkRead]:
        if user.role == "patient":
            rows = self.repo.list_for_patient(user.id)
        elif user.role == "caregiver":
            rows = self.repo.list_for_caregiver(user.id)
        elif user.role == "admin":
            rows = self.repo.list_all()
        else:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Unsupported role for caregiver link listing.",
            )
        return [CaregiverPatientLinkRead(**row) for row in rows]

    def update_link(self, user: AuthenticatedUser, link_id: UUID, payload: CaregiverPatientLinkUpdate) -> CaregiverPatientLinkRead:
        if user.role != "patient":
            raise HTTPException(status_code=403, detail="Only the patient can approve, reject, or change link permissions.")
        updates = payload.model_dump(exclude_unset=True)
        if not updates:
            raise HTTPException(status_code=422, detail="At least one link field must be provided.")
        row = self.repo.update_for_patient(link_id, updates)
        if row is None:
            raise HTTPException(status_code=404, detail="Caregiver link not found.")
        return CaregiverPatientLinkRead(**row)

    def delete_link(self, user: AuthenticatedUser, link_id: UUID) -> None:
        if not self.repo.delete_link(link_id):
            raise HTTPException(status_code=404, detail="Caregiver link not found.")
