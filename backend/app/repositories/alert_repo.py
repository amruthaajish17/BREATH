"""Supabase repository for patient alert thresholds, alerts, and notifications."""

from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from supabase import Client

ALERT_COLUMNS = (
    "id, patient_id, reading_id, rule_key, metric, observed_value, threshold_value, "
    "severity, status, message, acknowledged_by, acknowledged_at, triggered_at, "
    "created_at, updated_at"
)
NOTIFICATION_COLUMNS = (
    "id, alert_id, recipient_id, recipient_role, channel, delivery_status, detail, created_at"
)


class AlertRepository:
    """Encapsulates Supabase queries and RPC calls for alerts and notifications."""

    def __init__(self, client: Client) -> None:
        self._client = client

    def get_active_thresholds_for_device(
        self,
        device_identifier: str,
        device_secret_hash: str,
    ) -> list[dict[str, Any]]:
        """Return active, clinician-approved thresholds for the authenticated device's patient."""
        response = self._client.rpc(
            "get_active_alert_thresholds_for_device",
            {
                "p_device_identifier": device_identifier,
                "p_device_secret_hash": device_secret_hash,
            },
        ).execute()
        return [dict(row) for row in (response.data or [])]

    def create_sensor_alert(
        self,
        device_identifier: str,
        device_secret_hash: str,
        reading_id: UUID,
        rule_key: str,
    ) -> dict[str, Any] | None:
        """
        Create an alert atomically via PostgreSQL RPC if not suppressed by cooldown.
        Observed value, threshold, severity, and message are derived in-DB from
        stored sensor_readings and clinician-approved patient_alert_thresholds.
        """
        response = self._client.rpc(
            "create_sensor_alert",
            {
                "p_device_identifier": device_identifier,
                "p_device_secret_hash": device_secret_hash,
                "p_reading_id": str(reading_id),
                "p_rule_key": rule_key,
            },
        ).execute()
        rows = response.data or []
        return dict(rows[0]) if rows else None

    def get_alert_recipients_for_device(
        self,
        device_identifier: str,
        device_secret_hash: str,
    ) -> list[dict[str, Any]]:
        """Return the patient plus approved caregivers with receive_alerts=True."""
        response = self._client.rpc(
            "get_alert_recipients_for_device",
            {
                "p_device_identifier": device_identifier,
                "p_device_secret_hash": device_secret_hash,
            },
        ).execute()
        return [dict(row) for row in (response.data or [])]

    def record_notification(
        self,
        device_identifier: str,
        device_secret_hash: str,
        alert_id: UUID,
        recipient_id: UUID,
        recipient_role: str,
        channel: str,
        delivery_status: str,
        detail: str | None = None,
    ) -> dict[str, Any] | None:
        """Record a notification delivery attempt in public.alert_notifications."""
        response = self._client.rpc(
            "record_alert_notification",
            {
                "p_device_identifier": device_identifier,
                "p_device_secret_hash": device_secret_hash,
                "p_alert_id": str(alert_id),
                "p_recipient_id": str(recipient_id),
                "p_recipient_role": recipient_role,
                "p_channel": channel,
                "p_delivery_status": delivery_status,
                "p_detail": detail,
            },
        ).execute()
        rows = response.data or []
        return dict(rows[0]) if rows else None

    def list_alerts_for_patient(
        self,
        patient_id: UUID,
        status_filter: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[dict[str, Any]], int]:
        """List alerts for a patient under caller JWT RLS."""
        query = (
            self._client.table("alerts")
            .select(ALERT_COLUMNS, count="exact")
            .eq("patient_id", str(patient_id))
        )
        if status_filter is not None:
            query = query.eq("status", status_filter)

        response = (
            query.order("triggered_at", desc=True)
            .range(offset, offset + limit - 1)
            .execute()
        )
        rows = [dict(row) for row in (response.data or [])]
        total = response.count if response.count is not None else len(rows)
        return rows, int(total)

    def get_alert_by_id(self, alert_id: UUID) -> dict[str, Any] | None:
        """Fetch a single alert by ID under caller JWT RLS."""
        response = (
            self._client.table("alerts")
            .select(ALERT_COLUMNS)
            .eq("id", str(alert_id))
            .limit(1)
            .execute()
        )
        rows = response.data or []
        return dict(rows[0]) if rows else None

    def acknowledge_alert(self, alert_id: UUID) -> dict[str, Any] | None:
        """Mark an open alert as acknowledged using the secure PostgreSQL RPC."""
        response = self._client.rpc(
            "acknowledge_alert",
            {"p_alert_id": str(alert_id)},
        ).execute()
        rows = response.data or []
        return dict(rows[0]) if rows else None

    def list_notifications_for_recipient(
        self,
        recipient_id: UUID,
        limit: int = 50,
        offset: int = 0,
    ) -> list[dict[str, Any]]:
        """List notification audit records visible to the authenticated recipient."""
        response = (
            self._client.table("alert_notifications")
            .select(NOTIFICATION_COLUMNS)
            .eq("recipient_id", str(recipient_id))
            .order("created_at", desc=True)
            .range(offset, offset + limit - 1)
            .execute()
        )
        return [dict(row) for row in (response.data or [])]
