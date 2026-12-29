"""Supabase repository for user profiles in public.profiles."""

from typing import Any
from uuid import UUID

from supabase import Client

PROFILE_COLUMNS = "id, full_name, email, role, created_at, updated_at"


class ProfileRepository:
    """Encapsulates Supabase queries for public.profiles under user JWT RLS."""

    def __init__(self, client: Client) -> None:
        self._client = client

    def get_by_id(self, user_id: UUID) -> dict[str, Any] | None:
        """Return the profile row for user_id, or None if not provisioned."""
        response = (
            self._client.table("profiles")
            .select(PROFILE_COLUMNS)
            .eq("id", str(user_id))
            .limit(1)
            .execute()
        )
        rows = response.data or []
        return dict(rows[0]) if rows else None

    def create_profile(
        self,
        user_id: UUID,
        full_name: str,
        email: str,
        role: str,
    ) -> dict[str, Any]:
        """Insert a new row into public.profiles."""
        response = (
            self._client.table("profiles")
            .insert(
                {
                    "id": str(user_id),
                    "full_name": full_name,
                    "email": email,
                    "role": role,
                }
            )
            .execute()
        )
        rows = response.data or []
        if not rows:
            raise RuntimeError("Supabase did not return the created profile.")
        return dict(rows[0])

    def update_full_name(self, user_id: UUID, full_name: str) -> dict[str, Any] | None:
        """Update only full_name for the authenticated user's profile."""
        response = (
            self._client.table("profiles")
            .update({"full_name": full_name})
            .eq("id", str(user_id))
            .execute()
        )
        rows = response.data or []
        return dict(rows[0]) if rows else None

    def get_patient_profile(self, user_id: UUID) -> dict[str, Any] | None:
        response = self._client.table("patient_profiles").select(
            "user_id, date_of_birth, asthma_severity, height, personal_best_pef, created_at, updated_at"
        ).eq("user_id", str(user_id)).limit(1).execute()
        rows = response.data or []
        return dict(rows[0]) if rows else None

    def upsert_patient_profile(self, user_id: UUID, values: dict[str, Any]) -> dict[str, Any]:
        response = self._client.table("patient_profiles").upsert(
            {"user_id": str(user_id), **values}, on_conflict="user_id"
        ).execute()
        rows = response.data or []
        if not rows:
            raise RuntimeError("Supabase did not return the patient profile.")
        return dict(rows[0])
