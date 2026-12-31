"""Persistence operations for consent-based caregiver links."""
from typing import Any
from uuid import UUID
from supabase import Client

LINK_COLUMNS = "id, patient_id, caregiver_id, receive_alerts, view_health_data, status, created_at, updated_at"

class CaregiverRepository:
    def __init__(self, client: Client) -> None:
        self._client = client

    def create_request(self, patient_id: UUID, caregiver_id: UUID) -> dict[str, Any]:
        response = self._client.table("caregiver_patient_links").insert({
            "patient_id": str(patient_id), "caregiver_id": str(caregiver_id),
            "status": "pending", "receive_alerts": True, "view_health_data": False,
        }).execute()
        rows = response.data or []
        if not rows:
            raise RuntimeError("Supabase did not return the caregiver link.")
        return dict(rows[0])

    def list_for_patient(self, patient_id: UUID) -> list[dict[str, Any]]:
        response = self._client.table("caregiver_patient_links").select(LINK_COLUMNS).eq("patient_id", str(patient_id)).order("created_at", desc=True).execute()
        return [dict(row) for row in (response.data or [])]

    def list_for_caregiver(self, caregiver_id: UUID) -> list[dict[str, Any]]:
        response = self._client.table("caregiver_patient_links").select(LINK_COLUMNS).eq("caregiver_id", str(caregiver_id)).order("created_at", desc=True).execute()
        return [dict(row) for row in (response.data or [])]

    def list_all(self) -> list[dict[str, Any]]:
        response = self._client.table("caregiver_patient_links").select(LINK_COLUMNS).order("created_at", desc=True).execute()
        return [dict(row) for row in (response.data or [])]

    def has_approved_health_access(self, patient_id: UUID, caregiver_id: UUID) -> bool:
        response = (
            self._client.table("caregiver_patient_links")
            .select("id")
            .eq("patient_id", str(patient_id))
            .eq("caregiver_id", str(caregiver_id))
            .eq("status", "approved")
            .eq("view_health_data", True)
            .limit(1)
            .execute()
        )
        return bool(response.data)

    def has_approved_alert_access(self, patient_id: UUID, caregiver_id: UUID) -> bool:
        response = (
            self._client.table("caregiver_patient_links")
            .select("id")
            .eq("patient_id", str(patient_id))
            .eq("caregiver_id", str(caregiver_id))
            .eq("status", "approved")
            .eq("receive_alerts", True)
            .limit(1)
            .execute()
        )
        return bool(response.data)

    def update_for_patient(self, link_id: UUID, updates: dict[str, Any]) -> dict[str, Any] | None:
        response = self._client.table("caregiver_patient_links").update(updates).eq("id", str(link_id)).execute()
        rows = response.data or []
        return dict(rows[0]) if rows else None

    def delete_link(self, link_id: UUID) -> bool:
        response = self._client.table("caregiver_patient_links").delete().eq("id", str(link_id)).select("id").execute()
        return bool(response.data)
