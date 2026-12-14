"""Pydantic schemas for request validation and API responses."""

from app.schemas.health import HealthResponse
from app.schemas.profile import (
    AsthmaSeverity,
    CaregiverPatientLinkCreate,
    CaregiverPatientLinkRead,
    CaregiverPatientLinkUpdate,
    LinkStatus,
    PatientProfileRead,
    PatientProfileUpdate,
    ProfileRead,
    UserRole,
)
from app.schemas.sensor import (
    SensorDeviceCreate,
    SensorDeviceRegisterResponse,
    SensorDeviceResponse,
    SensorReadingCreate,
    SensorReadingIngestResponse,
    SensorReadingListResponse,
    SensorReadingResponse,
)

__all__ = [
    "AsthmaSeverity",
    "CaregiverPatientLinkCreate",
    "CaregiverPatientLinkRead",
    "CaregiverPatientLinkUpdate",
    "HealthResponse",
    "LinkStatus",
    "PatientProfileRead",
    "PatientProfileUpdate",
    "ProfileRead",
    "SensorDeviceCreate",
    "SensorDeviceRegisterResponse",
    "SensorDeviceResponse",
    "SensorReadingCreate",
    "SensorReadingIngestResponse",
    "SensorReadingListResponse",
    "SensorReadingResponse",
    "UserRole",
]
