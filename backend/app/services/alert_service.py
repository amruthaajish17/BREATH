"""Alert evaluation, history, acknowledgement, and caregiver notification orchestration."""

import logging
from typing import Any
from uuid import UUID

from fastapi import HTTPException, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedDevice, AuthenticatedUser
from app.repositories.alert_repo import AlertRepository
from app.repositories.caregiver_repo import CaregiverRepository
from app.schemas.alert import (
    AlertEvaluationSummary,
    AlertListResponse,
    AlertNotificationRead,
    AlertRead,
    AlertStatus,
)
from app.services.notification_service import NotificationService

logger = logging.getLogger("breath.backend.alerts")


def threshold_breached(observed: float, operator: str, threshold: float) -> bool:
    """Evaluate a single numeric reading against a configured threshold rule."""
    if operator == "gt":
        return observed > threshold
    if operator == "gte":
        return observed >= threshold
    if operator == "lt":
        return observed < threshold
    if operator == "lte":
        return observed <= threshold
    raise ValueError(f"Unsupported threshold operator: {operator}")


class AlertService:
    """Coordinates threshold evaluation, cooldown deduplication, history, and acknowledgement."""

    def __init__(
        self,
        repository: AlertRepository,
        caregiver_repository: CaregiverRepository | None = None,
        notification_service: NotificationService | None = None,
        settings: Settings | None = None,
    ) -> None:
        self._repo = repository
        self._caregiver_repo = caregiver_repository
        self._settings = settings or get_settings()
        self._notification_service = notification_service or NotificationService(
            repository=repository,
            settings=self._settings,
        )

    def _authorize_patient_alerts(self, user: AuthenticatedUser, patient_id: UUID) -> None:
        """Allow owning patient, approved caregiver with receive_alerts=True, or admin."""
        if user.role == "admin":
            return
        if user.role == "patient" and user.id == patient_id:
            return
        if (
            user.role == "caregiver"
            and self._caregiver_repo is not None
            and self._caregiver_repo.has_approved_alert_access(patient_id, user.id)
        ):
            return
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access alerts for this patient.",
        )

    def evaluate_reading_for_device(
        self,
        device: AuthenticatedDevice,
        reading_row: dict[str, Any],
    ) -> AlertEvaluationSummary:
        """
        Evaluate a newly ingested reading against patient-specific, clinician-approved
        thresholds. Never invents clinical thresholds if none are configured.
        """
        if not self._settings.alert_evaluation_enabled:
            return AlertEvaluationSummary(
                evaluated=False,
                reason="Alert evaluation is disabled (ALERT_EVALUATION_ENABLED=false).",
            )

        thresholds = self._repo.get_active_thresholds_for_device(
            device_identifier=device.device_identifier,
            device_secret_hash=device.secret_hash,
        )
        if not thresholds:
            return AlertEvaluationSummary(
                evaluated=True,
                alerts_created=0,
                reason="No clinician-approved thresholds configured for this patient.",
            )

        reading_id = UUID(str(reading_row["id"]))
        alerts_created = 0
        suppressed = 0
        notifications_recorded = 0
        recipients: list[dict[str, Any]] | None = None

        for rule in thresholds:
            if not rule.get("is_active", False) or not rule.get("clinician_approved", False):
                continue

            metric = str(rule["metric"])
            raw_value = reading_row.get(metric)
            if raw_value is None:
                continue

            observed = float(raw_value)
            threshold_val = float(rule["threshold_value"])
            operator = str(rule["operator"])
            if not threshold_breached(observed, operator, threshold_val):
                continue

            created_alert = self._repo.create_sensor_alert(
                device_identifier=device.device_identifier,
                device_secret_hash=device.secret_hash,
                reading_id=reading_id,
                rule_key=str(rule["rule_key"]),
            )

            if created_alert is None:
                suppressed += 1
                continue

            alerts_created += 1
            if recipients is None:
                recipients = self._repo.get_alert_recipients_for_device(
                    device_identifier=device.device_identifier,
                    device_secret_hash=device.secret_hash,
                )
            notifications_recorded += self._notification_service.dispatch_alert_notifications(
                device_identifier=device.device_identifier,
                device_secret_hash=device.secret_hash,
                alert=created_alert,
                recipients=recipients,
            )

        return AlertEvaluationSummary(
            evaluated=True,
            alerts_created=alerts_created,
            suppressed_by_cooldown=suppressed,
            notifications_recorded=notifications_recorded,
        )

    def list_alerts(
        self,
        user: AuthenticatedUser,
        patient_id: UUID | None = None,
        status_filter: AlertStatus | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> AlertListResponse:
        """List alert history for the target patient after explicit authorization."""
        target_patient_id = patient_id or user.id
        self._authorize_patient_alerts(user, target_patient_id)

        rows, total = self._repo.list_alerts_for_patient(
            patient_id=target_patient_id,
            status_filter=status_filter,
            limit=limit,
            offset=offset,
        )
        return AlertListResponse(
            items=[AlertRead(**row) for row in rows],
            total=total,
            limit=limit,
            offset=offset,
        )

    def acknowledge_alert(
        self,
        user: AuthenticatedUser,
        alert_id: UUID,
    ) -> AlertRead:
        """Acknowledge an alert if the caller is the patient, permitted caregiver, or admin."""
        existing = self._repo.get_alert_by_id(alert_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Alert not found.",
            )

        patient_id = UUID(str(existing["patient_id"]))
        self._authorize_patient_alerts(user, patient_id)

        if existing.get("status") != "open":
            return AlertRead(**existing)

        try:
            updated = self._repo.acknowledge_alert(alert_id=alert_id)
        except Exception as exc:
            message = str(exc).lower()
            if "not authorized" in message or "p0003" in message:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Not authorized to acknowledge this alert.",
                ) from exc
            if "alert not found" in message or "p0004" in message:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Alert not found.",
                ) from exc
            logger.warning("Alert acknowledgement failed (%s).", type(exc).__name__)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to acknowledge alert.",
            ) from exc

        if updated is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Alert not found.",
            )
        return AlertRead(**updated)

    def list_my_notifications(
        self,
        user: AuthenticatedUser,
        limit: int = 50,
        offset: int = 0,
    ) -> list[AlertNotificationRead]:
        """List notification audit records for the authenticated user."""
        rows = self._repo.list_notifications_for_recipient(
            recipient_id=user.id,
            limit=limit,
            offset=offset,
        )
        return [AlertNotificationRead(**row) for row in rows]
