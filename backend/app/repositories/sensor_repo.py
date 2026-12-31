"""Supabase repository for sensor devices and real-time ESP32 readings."""

from datetime import datetime
from typing import Any
from uuid import UUID

from supabase import Client

from app.schemas.sensor import SensorReadingCreate

SAFE_DEVICE_COLUMNS = (
    "id, patient_id, device_name, device_identifier, is_active, created_at, updated_at"
)
READING_COLUMNS = (
    "id, device_id, patient_id, heart_rate, spo2, body_temperature, "
    "room_temperature, humidity, air_quality, recorded_at, received_at, created_at"
)


class SensorRepository:
    """Encapsulates all Supabase PostgreSQL queries for sensor devices and readings."""

    def __init__(self, client: Client) -> None:
        self._client = client

    def create_device(
        self,
        patient_id: UUID,
        device_name: str,
        device_identifier: str,
        device_secret_hash: str,
    ) -> dict[str, Any]:
        """Insert a new registered ESP32 device and return safe metadata (no hash)."""
        response = (
            self._client.table("sensor_devices")
            .insert(
                {
                    "patient_id": str(patient_id),
                    "device_name": device_name,
                    "device_identifier": device_identifier,
                    "device_secret_hash": device_secret_hash,
                }
            )
            .execute()
        )
        rows = response.data or []
        if not rows:
            raise RuntimeError("Supabase did not return the created sensor device.")
        row = dict(rows[0])
        row.pop("device_secret_hash", None)
        return row

    def list_devices_for_patient(self, patient_id: UUID) -> list[dict[str, Any]]:
        """List registered devices belonging to the authenticated patient."""
        response = (
            self._client.table("sensor_devices")
            .select(SAFE_DEVICE_COLUMNS)
            .eq("patient_id", str(patient_id))
            .order("created_at", desc=True)
            .execute()
        )
        return [dict(item) for item in (response.data or [])]

    def ingest_reading(
        self,
        device_identifier: str,
        device_secret_hash: str,
        payload: SensorReadingCreate,
    ) -> dict[str, Any]:
        """Store a verified ESP32 reading via the SECURITY DEFINER PostgreSQL RPC."""
        response = self._client.rpc(
            "ingest_sensor_reading",
            {
                "p_device_identifier": device_identifier,
                "p_device_secret_hash": device_secret_hash,
                "p_heart_rate": payload.heart_rate,
                "p_spo2": payload.spo2,
                "p_body_temperature": payload.body_temperature,
                "p_room_temperature": payload.room_temperature,
                "p_humidity": payload.humidity,
                "p_air_quality": payload.air_quality,
                "p_recorded_at": payload.recorded_at.isoformat(),
            },
        ).execute()
        rows = response.data or []
        if not rows:
            raise RuntimeError("Supabase did not return the stored sensor reading.")
        return dict(rows[0])

    def get_readings_for_patient(
        self,
        patient_id: UUID,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[dict[str, Any]], int]:
        """Query historical readings for a single patient with optional date filters and pagination."""
        query = (
            self._client.table("sensor_readings")
            .select(READING_COLUMNS, count="exact")
            .eq("patient_id", str(patient_id))
        )
        if start_date is not None:
            query = query.gte("recorded_at", start_date.isoformat())
        if end_date is not None:
            query = query.lte("recorded_at", end_date.isoformat())

        response = (
            query.order("recorded_at", desc=True)
            .range(offset, offset + limit - 1)
            .execute()
        )
        rows = [dict(item) for item in (response.data or [])]
        total = response.count if response.count is not None else len(rows)
        return rows, int(total)

    def get_latest_reading_for_patient(self, patient_id: UUID) -> dict[str, Any] | None:
        """Fetch the most recent sensor reading for the given patient."""
        response = (
            self._client.table("sensor_readings")
            .select(READING_COLUMNS)
            .eq("patient_id", str(patient_id))
            .order("recorded_at", desc=True)
            .limit(1)
            .execute()
        )
        rows = response.data or []
        return dict(rows[0]) if rows else None
