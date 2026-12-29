"""Patient baseline, descriptive analytics, and CSV report endpoints."""

from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_patient, get_current_user
from app.db.supabase import create_user_supabase_client
from app.repositories.caregiver_repo import CaregiverRepository
from app.repositories.profile_repo import ProfileRepository
from app.repositories.sensor_repo import SensorRepository
from app.schemas.analytics import SensorAnalyticsResponse
from app.schemas.profile import PatientProfileRead, PatientProfileUpdate
from app.services.analytics_service import AnalyticsService, build_readings_csv

router = APIRouter(tags=["Patient Data & Analytics"])


def authorize_patient_data_access(
    user: AuthenticatedUser,
    patient_id: UUID,
    caregiver_repo: CaregiverRepository,
) -> None:
    """Explicitly authorize owning patient, approved caregiver (view_health_data), or admin."""
    if user.role == "admin":
        return
    if user.role == "patient" and user.id == patient_id:
        return
    if user.role == "caregiver" and caregiver_repo.has_approved_health_access(patient_id, user.id):
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Not authorized to access this patient's health data.",
    )


def _validate_date_range(start_date: datetime | None, end_date: datetime | None) -> None:
    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="start_date must be earlier than or equal to end_date.",
        )


@router.get("/patients/me/baseline", response_model=PatientProfileRead, summary="Get my asthma baseline")
async def get_baseline(user: AuthenticatedUser = Depends(get_current_patient)) -> PatientProfileRead:
    row = ProfileRepository(create_user_supabase_client(user.access_token)).get_patient_profile(user.id)
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient baseline not found.")
    return PatientProfileRead(**row)


@router.put("/patients/me/baseline", response_model=PatientProfileRead, summary="Create or update my asthma baseline")
async def update_baseline(
    payload: PatientProfileUpdate,
    user: AuthenticatedUser = Depends(get_current_patient),
) -> PatientProfileRead:
    values = payload.model_dump(exclude_unset=True)
    row = ProfileRepository(create_user_supabase_client(user.access_token)).upsert_patient_profile(user.id, values)
    return PatientProfileRead(**row)


@router.get("/analytics/{patient_id}", response_model=SensorAnalyticsResponse, summary="Get descriptive sensor analytics")
async def get_analytics(
    patient_id: UUID,
    start_date: datetime | None = Query(default=None),
    end_date: datetime | None = Query(default=None),
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> SensorAnalyticsResponse:
    _validate_date_range(start_date, end_date)
    client = create_user_supabase_client(user.access_token)
    authorize_patient_data_access(user, patient_id, CaregiverRepository(client))
    return AnalyticsService(SensorRepository(client), max_rows=settings.max_export_rows).summarize(
        patient_id, start_date, end_date
    )


@router.get("/reports/{patient_id}/readings.csv", summary="Download authorized sensor readings as CSV")
async def download_readings_report(
    patient_id: UUID,
    start_date: datetime | None = Query(default=None),
    end_date: datetime | None = Query(default=None),
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> StreamingResponse:
    _validate_date_range(start_date, end_date)
    client = create_user_supabase_client(user.access_token)
    authorize_patient_data_access(user, patient_id, CaregiverRepository(client))
    analytics_service = AnalyticsService(SensorRepository(client), max_rows=settings.max_export_rows)
    rows, _ = analytics_service.fetch_readings(patient_id, start_date, end_date)
    csv_content = build_readings_csv(rows)
    return StreamingResponse(
        iter([csv_content]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=breath-readings-{patient_id}.csv"},
    )
