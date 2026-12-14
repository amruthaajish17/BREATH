"""Pydantic schemas aligned with Phase 3 Supabase core tables."""

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

UserRole = Literal["patient", "caregiver", "admin"]
AsthmaSeverity = Literal["intermittent", "mild", "moderate", "severe"]
LinkStatus = Literal["pending", "approved", "rejected"]


class ProfileBase(BaseModel):
    """Shared fields for public.profiles."""

    full_name: str = Field(..., min_length=1, max_length=200)
    email: str = Field(..., min_length=3, max_length=320)
    role: UserRole = "patient"


class ProfileRead(ProfileBase):
    """Read schema for public.profiles."""

    id: UUID
    created_at: datetime
    updated_at: datetime


class PatientProfileBase(BaseModel):
    """Shared fields for public.patient_profiles."""

    date_of_birth: date | None = None
    asthma_severity: AsthmaSeverity | None = None
    height: float | None = Field(default=None, gt=0, le=300, description="Height in cm")
    personal_best_pef: float | None = Field(
        default=None,
        gt=0,
        le=1000,
        description="Personal best Peak Expiratory Flow in L/min",
    )


class PatientProfileUpdate(PatientProfileBase):
    """Payload for updating patient baseline clinical details."""


class PatientProfileRead(PatientProfileBase):
    """Read schema for public.patient_profiles."""

    user_id: UUID
    created_at: datetime
    updated_at: datetime


class CaregiverPatientLinkCreate(BaseModel):
    """Payload for creating a caregiver-patient link request."""

    patient_id: UUID
    caregiver_id: UUID
    receive_alerts: bool = True
    view_health_data: bool = False

    @model_validator(mode="after")
    def validate_distinct_parties(self) -> "CaregiverPatientLinkCreate":
        if self.patient_id == self.caregiver_id:
            raise ValueError("patient_id and caregiver_id must be different users.")
        return self


class CaregiverPatientLinkUpdate(BaseModel):
    """Payload for a patient to approve/reject or adjust link permissions."""

    status: LinkStatus | None = None
    receive_alerts: bool | None = None
    view_health_data: bool | None = None


class CaregiverPatientLinkRead(BaseModel):
    """Read schema for public.caregiver_patient_links."""

    id: UUID
    patient_id: UUID
    caregiver_id: UUID
    receive_alerts: bool
    view_health_data: bool
    status: LinkStatus
    created_at: datetime
    updated_at: datetime
