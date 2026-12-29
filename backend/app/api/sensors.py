"""FastAPI endpoints for ESP32 sensor device registration and telemetry ingestion."""

from datetime import datetime

from fastapi import APIRouter, Depends, Query, status
from supabase import Client

from app.core.config import Settings, get_settings
from app.core.security import (
    AuthenticatedDevice,
    AuthenticatedUser,
    get_current_device,
    get_current_patient,
)
from app.db.supabase import create_user_supabase_client, require_supabase_client
from app.repositories.alert_repo import AlertRepository
from app.repositories.sensor_repo import SensorRepository
from app.schemas.sensor import (
    SensorDeviceCreate,
    SensorDeviceRegisterResponse,
    SensorDeviceResponse,
    SensorReadingCreate,
    SensorReadingIngestResponse,
    SensorReadingListResponse,
    SensorReadingResponse,
)
from app.services.alert_service import AlertService
from app.services.sensor_service import SensorService

router = APIRouter(prefix="/sensors", tags=["Sensors"])


def get_device_sensor_service(
    supabase: Client = Depends(require_supabase_client),
    settings: Settings = Depends(get_settings),
) -> SensorService:
    """Service dependency for ESP32 device ingestion endpoints."""
    alert_service = (
        AlertService(repository=AlertRepository(supabase), settings=settings)
        if settings.alert_evaluation_enabled
        else None
    )
    return SensorService(SensorRepository(supabase), alert_service=alert_service)


def get_patient_sensor_service(
    patient: AuthenticatedUser = Depends(get_current_patient),
) -> SensorService:
    """Service dependency scoped to the authenticated patient's Supabase JWT."""
    user_client = create_user_supabase_client(patient.access_token)
    return SensorService(SensorRepository(user_client))


@router.post(
    "/devices",
    response_model=SensorDeviceRegisterResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register an ESP32 sensor device",
    description=(
        "Register a new ESP32 device for the authenticated patient. "
        "Returns the device_secret once; only its SHA-256 hash is stored."
    ),
)
async def register_sensor_device(
    payload: SensorDeviceCreate,
    patient: AuthenticatedUser = Depends(get_current_patient),
    service: SensorService = Depends(get_patient_sensor_service),
) -> SensorDeviceRegisterResponse:
    return service.register_device(patient=patient, payload=payload)


@router.get(
    "/devices",
    response_model=list[SensorDeviceResponse],
    summary="List registered ESP32 devices",
    description="Return all sensor devices registered to the authenticated patient.",
)
async def list_sensor_devices(
    patient: AuthenticatedUser = Depends(get_current_patient),
    service: SensorService = Depends(get_patient_sensor_service),
) -> list[SensorDeviceResponse]:
    return service.list_devices(patient=patient)


@router.post(
    "/readings",
    response_model=SensorReadingIngestResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Ingest ESP32 sensor readings",
    description=(
        "Receive physiological and environmental measurements from a registered, active ESP32 device. "
        "Ownership (patient_id) is always derived from the authenticated device record."
    ),
)
async def ingest_sensor_reading(
    payload: SensorReadingCreate,
    device: AuthenticatedDevice = Depends(get_current_device),
    service: SensorService = Depends(get_device_sensor_service),
) -> SensorReadingIngestResponse:
    return service.submit_reading(device=device, payload=payload)


@router.get(
    "/readings",
    response_model=SensorReadingListResponse,
    summary="Retrieve historical sensor readings",
    description=(
        "Return paginated historical sensor readings for the authenticated patient, "
        "with optional ISO-8601 date filtering."
    ),
)
async def get_sensor_readings(
    start_date: datetime | None = Query(
        default=None,
        description="Filter readings recorded at or after this ISO-8601 timestamp.",
    ),
    end_date: datetime | None = Query(
        default=None,
        description="Filter readings recorded at or before this ISO-8601 timestamp.",
    ),
    limit: int = Query(default=50, ge=1, le=200, description="Maximum rows to return."),
    offset: int = Query(default=0, ge=0, description="Pagination offset."),
    patient: AuthenticatedUser = Depends(get_current_patient),
    service: SensorService = Depends(get_patient_sensor_service),
) -> SensorReadingListResponse:
    return service.get_patient_readings(
        patient=patient,
        start_date=start_date,
        end_date=end_date,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/latest",
    response_model=SensorReadingResponse,
    summary="Retrieve latest sensor reading",
    description="Return the most recent sensor reading recorded for the authenticated patient.",
)
async def get_latest_sensor_reading(
    patient: AuthenticatedUser = Depends(get_current_patient),
    service: SensorService = Depends(get_patient_sensor_service),
) -> SensorReadingResponse:
    return service.get_latest_reading(patient=patient)
