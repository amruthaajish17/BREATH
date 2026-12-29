"""FastAPI endpoints for alert history, acknowledgement, and notification logs."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user
from app.db.supabase import create_user_supabase_client
from app.repositories.alert_repo import AlertRepository
from app.repositories.caregiver_repo import CaregiverRepository
from app.schemas.alert import (
    AlertAcknowledgeRequest,
    AlertListResponse,
    AlertNotificationRead,
    AlertRead,
    AlertStatus,
)
from app.services.alert_service import AlertService

router = APIRouter(prefix="/alerts", tags=["Alerts"])


def get_alert_service(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> AlertService:
    """Service dependency scoped to the authenticated caller's Supabase JWT."""
    client = create_user_supabase_client(user.access_token)
    return AlertService(
        repository=AlertRepository(client),
        caregiver_repository=CaregiverRepository(client),
        settings=settings,
    )


@router.get(
    "",
    response_model=AlertListResponse,
    summary="List alert history",
    description=(
        "Retrieve paginated alerts for the authenticated patient, or for a specified "
        "patient_id when called by an approved caregiver (with receive_alerts=true) or admin."
    ),
)
async def list_alerts(
    patient_id: UUID | None = Query(
        default=None,
        description="Target patient UUID (defaults to the authenticated user's ID).",
    ),
    status_filter: AlertStatus | None = Query(
        default=None,
        alias="status",
        description="Optional status filter: open, acknowledged, or resolved.",
    ),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    user: AuthenticatedUser = Depends(get_current_user),
    service: AlertService = Depends(get_alert_service),
) -> AlertListResponse:
    return service.list_alerts(
        user=user,
        patient_id=patient_id,
        status_filter=status_filter,
        limit=limit,
        offset=offset,
    )


@router.post(
    "/{alert_id}/acknowledge",
    response_model=AlertRead,
    summary="Acknowledge an alert",
    description=(
        "Mark an open alert as acknowledged. Allowed for the owning patient, "
        "an approved caregiver with receive_alerts=true, or an admin."
    ),
)
async def acknowledge_alert(
    alert_id: UUID,
    payload: AlertAcknowledgeRequest | None = None,
    user: AuthenticatedUser = Depends(get_current_user),
    service: AlertService = Depends(get_alert_service),
) -> AlertRead:
    _ = payload
    return service.acknowledge_alert(user=user, alert_id=alert_id)


@router.get(
    "/notifications/me",
    response_model=list[AlertNotificationRead],
    summary="List my alert notifications",
    description="Return email/push notification audit records for the authenticated user.",
)
async def list_my_notifications(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    user: AuthenticatedUser = Depends(get_current_user),
    service: AlertService = Depends(get_alert_service),
) -> list[AlertNotificationRead]:
    return service.list_my_notifications(user=user, limit=limit, offset=offset)
