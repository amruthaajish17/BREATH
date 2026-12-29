"""Consent-based caregiver/patient relationship endpoints."""
from uuid import UUID
from fastapi import APIRouter, Depends, Response, status
from app.core.security import AuthenticatedUser, get_current_user
from app.db.supabase import create_user_supabase_client
from app.repositories.caregiver_repo import CaregiverRepository
from app.schemas.profile import CaregiverPatientLinkCreate, CaregiverPatientLinkRead, CaregiverPatientLinkUpdate
from app.services.caregiver_service import CaregiverService

router = APIRouter(prefix="/caregivers", tags=["Caregivers"])

def get_service(user: AuthenticatedUser = Depends(get_current_user)) -> CaregiverService:
    return CaregiverService(CaregiverRepository(create_user_supabase_client(user.access_token)))

@router.post("/links", response_model=CaregiverPatientLinkRead, status_code=status.HTTP_201_CREATED, summary="Request a patient-caregiver link")
async def request_link(payload: CaregiverPatientLinkCreate, user: AuthenticatedUser = Depends(get_current_user), service: CaregiverService = Depends(get_service)):
    return service.request_link(user, payload)

@router.get("/links", response_model=list[CaregiverPatientLinkRead], summary="List my caregiver links")
async def list_links(user: AuthenticatedUser = Depends(get_current_user), service: CaregiverService = Depends(get_service)):
    return service.list_links(user)

@router.patch("/links/{link_id}", response_model=CaregiverPatientLinkRead, summary="Approve/reject a request or change permissions")
async def update_link(link_id: UUID, payload: CaregiverPatientLinkUpdate, user: AuthenticatedUser = Depends(get_current_user), service: CaregiverService = Depends(get_service)):
    return service.update_link(user, link_id, payload)

@router.delete("/links/{link_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Remove a caregiver link")
async def delete_link(link_id: UUID, user: AuthenticatedUser = Depends(get_current_user), service: CaregiverService = Depends(get_service)):
    service.delete_link(user, link_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
