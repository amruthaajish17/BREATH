"""Notification provider interfaces and dispatch service for email and push alerts."""

from dataclasses import dataclass
from email.message import EmailMessage
import logging
import smtplib
from typing import Any, Protocol
from uuid import UUID

import httpx

from app.core.config import Settings, get_settings
from app.repositories.alert_repo import AlertRepository

logger = logging.getLogger("breath.backend.notifications")


@dataclass(frozen=True)
class NotificationResult:
    """Outcome of a single notification dispatch attempt."""

    channel: str
    delivery_status: str
    detail: str | None = None


class NotificationProvider(Protocol):
    """Interface for email and push notification providers."""

    channel: str

    def send(
        self,
        recipient: dict[str, Any],
        alert: dict[str, Any],
    ) -> NotificationResult:
        """Attempt delivery and report 'sent', 'skipped_unconfigured', or 'failed'."""
        ...


class EmailNotificationProvider:
    """SMTP email notification provider; never pretends delivery if unconfigured."""

    channel = "email"

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def send(
        self,
        recipient: dict[str, Any],
        alert: dict[str, Any],
    ) -> NotificationResult:
        if not self._settings.is_email_configured:
            return NotificationResult(
                channel=self.channel,
                delivery_status="skipped_unconfigured",
                detail="Email provider (SMTP_HOST / SMTP_FROM_EMAIL) is not configured.",
            )

        to_email = recipient.get("email")
        if not to_email:
            return NotificationResult(
                channel=self.channel,
                delivery_status="failed",
                detail="Recipient email address is missing.",
            )

        msg = EmailMessage()
        msg["Subject"] = f"[BREATH Alert - {str(alert.get('severity', '')).upper()}] {alert.get('metric', 'sensor')}"
        msg["From"] = self._settings.smtp_from_email
        msg["To"] = str(to_email)
        msg.set_content(str(alert.get("message", "BREATH sensor alert triggered.")))

        try:
            with smtplib.SMTP(self._settings.smtp_host, self._settings.smtp_port, timeout=10) as smtp:
                if self._settings.smtp_use_tls:
                    smtp.starttls()
                if self._settings.smtp_username and self._settings.smtp_password:
                    smtp.login(self._settings.smtp_username, self._settings.smtp_password)
                smtp.send_message(msg)
            return NotificationResult(
                channel=self.channel,
                delivery_status="sent",
                detail="Email dispatched via SMTP.",
            )
        except Exception as exc:
            logger.warning("Email notification delivery failed (%s).", type(exc).__name__)
            return NotificationResult(
                channel=self.channel,
                delivery_status="failed",
                detail=f"SMTP delivery failed ({type(exc).__name__}).",
            )


class PushNotificationProvider:
    """HTTP webhook push notification provider; never pretends delivery if unconfigured."""

    channel = "push"

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def send(
        self,
        recipient: dict[str, Any],
        alert: dict[str, Any],
    ) -> NotificationResult:
        if not self._settings.is_push_configured:
            return NotificationResult(
                channel=self.channel,
                delivery_status="skipped_unconfigured",
                detail="Push provider (PUSH_WEBHOOK_URL) is not configured.",
            )

        headers = {"Content-Type": "application/json"}
        if self._settings.push_api_key:
            headers["Authorization"] = f"Bearer {self._settings.push_api_key}"

        payload = {
            "recipient_id": str(recipient["recipient_id"]),
            "recipient_role": recipient.get("recipient_role"),
            "alert_id": str(alert["id"]),
            "patient_id": str(alert["patient_id"]),
            "severity": alert.get("severity"),
            "metric": alert.get("metric"),
            "message": alert.get("message"),
        }

        try:
            response = httpx.post(
                self._settings.push_webhook_url,  # type: ignore[arg-type]
                json=payload,
                headers=headers,
                timeout=10.0,
            )
            if 200 <= response.status_code < 300:
                return NotificationResult(
                    channel=self.channel,
                    delivery_status="sent",
                    detail=f"Push webhook responded HTTP {response.status_code}.",
                )
            return NotificationResult(
                channel=self.channel,
                delivery_status="failed",
                detail=f"Push webhook returned HTTP {response.status_code}.",
            )
        except Exception as exc:
            logger.warning("Push notification delivery failed (%s).", type(exc).__name__)
            return NotificationResult(
                channel=self.channel,
                delivery_status="failed",
                detail=f"Push delivery failed ({type(exc).__name__}).",
            )


class NotificationService:
    """Dispatches alert notifications across configured channels and records audit rows."""

    def __init__(
        self,
        repository: AlertRepository,
        providers: list[NotificationProvider] | None = None,
        settings: Settings | None = None,
    ) -> None:
        app_settings = settings or get_settings()
        self._repo = repository
        self._providers: list[NotificationProvider] = (
            providers
            if providers is not None
            else [
                EmailNotificationProvider(app_settings),
                PushNotificationProvider(app_settings),
            ]
        )

    def dispatch_alert_notifications(
        self,
        device_identifier: str,
        device_secret_hash: str,
        alert: dict[str, Any],
        recipients: list[dict[str, Any]],
    ) -> int:
        """Send email/push notifications to eligible recipients and record each attempt."""
        recorded = 0
        alert_id = UUID(str(alert["id"]))

        for recipient in recipients:
            recipient_id = UUID(str(recipient["recipient_id"]))
            recipient_role = str(recipient.get("recipient_role", "patient"))

            for provider in self._providers:
                result = provider.send(recipient=recipient, alert=alert)
                self._repo.record_notification(
                    device_identifier=device_identifier,
                    device_secret_hash=device_secret_hash,
                    alert_id=alert_id,
                    recipient_id=recipient_id,
                    recipient_role=recipient_role,
                    channel=result.channel,
                    delivery_status=result.delivery_status,
                    detail=result.detail,
                )
                recorded += 1

        return recorded
