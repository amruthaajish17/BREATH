"""Pydantic schemas for ESP32 sensor devices and real-time sensor readings."""

from datetime import datetime, timedelta, timezone
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class SensorDeviceCreate(BaseModel):
    """Payload for registering an ESP32 sensor device for the authenticated patient."""

    model_config = ConfigDict(extra="forbid")

    device_name: str = Field(..., min_length=1, max_length=100)
    device_identifier: str = Field(
        ...,
        min_length=3,
        max_length=100,
        pattern=r"^[A-Za-z0-9._:-]+$",
        description="Unique hardware identifier (e.g., ESP32 MAC or serial ID).",
    )

    @field_validator("device_name", "device_identifier", mode="before")
    @classmethod
    def strip_text(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip()
        return value


class SensorDeviceResponse(BaseModel):
    """Safe device representation without exposing any secret or secret hash."""

    id: UUID
    patient_id: UUID
    device_name: str
    device_identifier: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class SensorDeviceRegisterResponse(SensorDeviceResponse):
    """Returned once upon device registration; includes the plaintext secret to flash onto ESP32."""

    device_secret: str


class SensorReadingCreate(BaseModel):
    """Validated ESP32 telemetry payload (MAX30102, DHT22, MQ135)."""

    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    heart_rate: float | None = Field(
        default=None,
        ge=25.0,
        le=250.0,
        description="Heart rate in BPM (MAX30102).",
    )
    spo2: float | None = Field(
        default=None,
        ge=50.0,
        le=100.0,
        description="Blood oxygen saturation percentage (MAX30102).",
    )
    body_temperature: float | None = Field(
        default=None,
        ge=30.0,
        le=45.0,
        description="Body temperature in degrees Celsius.",
    )
    room_temperature: float | None = Field(
        default=None,
        ge=-20.0,
        le=70.0,
        description="Ambient room temperature in degrees Celsius (DHT22).",
    )
    humidity: float | None = Field(
        default=None,
        ge=0.0,
        le=100.0,
        description="Relative ambient humidity percentage (DHT22).",
    )
    air_quality: float | None = Field(
        default=None,
        ge=0.0,
        le=10000.0,
        description="Air quality / gas reading from MQ135.",
    )
    recorded_at: datetime = Field(
        ...,
        description="ISO-8601 timestamp recorded by the ESP32 device.",
    )

    @field_validator("recorded_at")
    @classmethod
    def ensure_timezone_aware_and_not_far_future(cls, value: datetime) -> datetime:
        normalized = (
            value.replace(tzinfo=timezone.utc)
            if value.tzinfo is None or value.utcoffset() is None
            else value
        )
        max_allowed = datetime.now(timezone.utc) + timedelta(minutes=10)
        if normalized.astimezone(timezone.utc) > max_allowed:
            raise ValueError("recorded_at cannot be more than 10 minutes in the future.")
        return normalized

    @model_validator(mode="after")
    def require_at_least_one_measurement(self) -> "SensorReadingCreate":
        measurements = (
            self.heart_rate,
            self.spo2,
            self.body_temperature,
            self.room_temperature,
            self.humidity,
            self.air_quality,
        )
        if all(value is None for value in measurements):
            raise ValueError("At least one sensor measurement must be provided.")
        return self


class SensorReadingResponse(BaseModel):
    """Stored sensor reading returned by API endpoints."""

    id: UUID
    device_id: UUID
    patient_id: UUID
    heart_rate: float | None = None
    spo2: float | None = None
    body_temperature: float | None = None
    room_temperature: float | None = None
    humidity: float | None = None
    air_quality: float | None = None
    recorded_at: datetime
    received_at: datetime
    created_at: datetime


class SensorReadingIngestResponse(BaseModel):
    """Response returned after successful ESP32 sensor reading ingestion."""

    status: Literal["accepted"] = "accepted"
    message: str = "Sensor reading stored successfully."
    reading: SensorReadingResponse
    alerts_triggered: int = 0


class SensorReadingListResponse(BaseModel):
    """Paginated list of historical sensor readings."""

    items: list[SensorReadingResponse]
    total: int
    limit: int
    offset: int
