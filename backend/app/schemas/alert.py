"""Pydantic schemas for patient-specific alert thresholds, alerts, and notifications."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

AlertSeverity = Literal["low", "medium", "high", "critical"]
AlertStatus = Literal["open", "acknowledged", "resolved"]
AlertMetric = Literal[
    "heart_rate",
    "spo2",
    "body_temperature",
    "room_temperature",
    "humidity",
    "air_quality",
]
ThresholdOperator = Literal["gt", "gte", "lt", "lte"]
NotificationChannel = Literal["email", "push"]
NotificationDeliveryStatus = Literal["sent", "skipped_unconfigured", "failed"]


class AlertThresholdRead(BaseModel):
    """Clinician-approved, patient-specific alert threshold rule."""

    id: UUID
    patient_id: UUID
    rule_key: str
    metric: AlertMetric
    operator: ThresholdOperator
    threshold_value: float
    severity: AlertSeverity
    cooldown_seconds: int = Field(default=900, ge=0)
    is_active: bool
    clinician_approved: bool
    approved_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class AlertRead(BaseModel):
    """Alert record returned to authorized patients, caregivers, or admins."""

    id: UUID
    patient_id: UUID
    reading_id: UUID | None = None
    rule_key: str
    metric: str
    observed_value: float
    threshold_value: float
    severity: AlertSeverity
    status: AlertStatus
    message: str
    acknowledged_by: UUID | None = None
    acknowledged_at: datetime | None = None
    triggered_at: datetime
    created_at: datetime
    updated_at: datetime


class AlertAcknowledgeRequest(BaseModel):
    """Empty strict body for alert acknowledgement; rejects attempts to alter alert fields."""

    model_config = ConfigDict(extra="forbid")


class AlertListResponse(BaseModel):
    """Paginated alert history response."""

    items: list[AlertRead]
    total: int
    limit: int
    offset: int


class AlertNotificationRead(BaseModel):
    """Audit record for an email or push notification dispatch attempt."""

    id: UUID
    alert_id: UUID
    recipient_id: UUID
    recipient_role: Literal["patient", "caregiver"]
    channel: NotificationChannel
    delivery_status: NotificationDeliveryStatus
    detail: str | None = None
    created_at: datetime


class AlertEvaluationSummary(BaseModel):
    """Internal summary of alert evaluation for an ingested sensor reading."""

    evaluated: bool
    alerts_created: int = 0
    suppressed_by_cooldown: int = 0
    notifications_recorded: int = 0
    reason: str | None = None
