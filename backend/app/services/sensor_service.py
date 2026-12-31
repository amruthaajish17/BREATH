"""Business logic for ESP32 sensor device registration and telemetry ingestion."""

from datetime import datetime
import logging

from typing import TYPE_CHECKING

from fastapi import HTTPException, status

from app.core.security import (
    AuthenticatedDevice,
    AuthenticatedUser,
    generate_device_secret,
    hash_device_secret,
)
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

if TYPE_CHECKING:
    from app.services.alert_service import AlertService

logger = logging.getLogger("breath.backend.sensors")


class SensorService:
    """Coordinates validation, security checks, and persistence for sensor APIs."""

    def __init__(
        self,
        repository: SensorRepository,
        alert_service: "AlertService | None" = None,
    ) -> None:
        self._repo = repository
        self._alert_service = alert_service

    def register_device(
        self,
        patient: AuthenticatedUser,
        payload: SensorDeviceCreate,
    ) -> SensorDeviceRegisterResponse:
        """Register an ESP32 device for the authenticated patient and return a one-time secret."""
        raw_secret = generate_device_secret()
        secret_hash = hash_device_secret(raw_secret)

        try:
            row = self._repo.create_device(
                patient_id=patient.id,
                device_name=payload.device_name,
                device_identifier=payload.device_identifier,
                device_secret_hash=secret_hash,
            )
        except Exception as exc:
            message = str(exc).lower()
            if "duplicate" in message or "unique" in message or "23505" in message:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="A sensor device with this device_identifier is already registered.",
                ) from exc
            logger.warning("Failed to register sensor device (%s).", type(exc).__name__)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to register sensor device.",
            ) from exc

        return SensorDeviceRegisterResponse(**row, device_secret=raw_secret)

    def list_devices(self, patient: AuthenticatedUser) -> list[SensorDeviceResponse]:
        """Return all sensor devices owned by the authenticated patient."""
        rows = self._repo.list_devices_for_patient(patient.id)
        return [SensorDeviceResponse(**row) for row in rows]

    def submit_reading(
        self,
        device: AuthenticatedDevice,
        payload: SensorReadingCreate,
    ) -> SensorReadingIngestResponse:
        """Persist a validated reading for the authenticated device's linked patient."""
        try:
            row = self._repo.ingest_reading(
                device_identifier=device.device_identifier,
                device_secret_hash=device.secret_hash,
                payload=payload,
            )
        except Exception as exc:
            message = str(exc).lower()
            if "inactive" in message or "p0002" in message:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Sensor device is inactive.",
                ) from exc
            if "invalid device credentials" in message or "p0001" in message:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid device credentials.",
                ) from exc
            logger.warning("Failed to store sensor reading (%s).", type(exc).__name__)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to store sensor reading.",
            ) from exc

        alerts_triggered = 0
        if self._alert_service is not None:
            try:
                summary = self._alert_service.evaluate_reading_for_device(device=device, reading_row=row)
                alerts_triggered = summary.alerts_created
            except Exception as exc:
                logger.warning("Alert evaluation failed after reading ingestion (%s).", type(exc).__name__)

        return SensorReadingIngestResponse(
            reading=SensorReadingResponse(**row),
            alerts_triggered=alerts_triggered,
        )

    def get_patient_readings(
        self,
        patient: AuthenticatedUser,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> SensorReadingListResponse:
        """Retrieve paginated historical readings for the authenticated patient."""
        if start_date is not None and end_date is not None and start_date > end_date:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="start_date must be earlier than or equal to end_date.",
            )

        rows, total = self._repo.get_readings_for_patient(
            patient_id=patient.id,
            start_date=start_date,
            end_date=end_date,
            limit=limit,
            offset=offset,
        )
        return SensorReadingListResponse(
            items=[SensorReadingResponse(**row) for row in rows],
            total=total,
            limit=limit,
            offset=offset,
        )

    def get_latest_reading(self, patient: AuthenticatedUser) -> SensorReadingResponse:
        """Return the latest sensor reading for the authenticated patient."""
        row = self._repo.get_latest_reading_for_patient(patient.id)
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No sensor readings found for this patient.",
            )
        return SensorReadingResponse(**row)
