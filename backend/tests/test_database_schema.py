"""Tests validating Phase 3 SQL migration structure and Pydantic schemas."""

from pathlib import Path
import sys
from uuid import uuid4

from pydantic import ValidationError
import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.schemas.profile import (  # noqa: E402
    CaregiverPatientLinkCreate,
    PatientProfileUpdate,
    ProfileRead,
)

MIGRATION_PATH = BACKEND_DIR / "supabase" / "migrations" / "001_phase3_core_tables.sql"


def _strip_sql_comments(sql: str) -> str:
    return "\n".join(
        line for line in sql.splitlines() if not line.lstrip().startswith("--")
    )


def test_phase3_migration_file_exists_and_defines_only_core_tables() -> None:
    assert MIGRATION_PATH.exists()
    sql = MIGRATION_PATH.read_text(encoding="utf-8")
    ddl = _strip_sql_comments(sql)

    # All three Phase 3 tables exist
    assert "CREATE TABLE IF NOT EXISTS public.profiles" in ddl
    assert "CREATE TABLE IF NOT EXISTS public.patient_profiles" in ddl
    assert "CREATE TABLE IF NOT EXISTS public.caregiver_patient_links" in ddl

    # Out-of-scope tables must not be created yet
    assert "sensor_readings" not in ddl.lower()
    assert "predictions" not in ddl.lower()

    # Passwords must never be stored in profiles
    assert "password" not in ddl.lower()

    # Doctor role must not be included in DDL
    assert "'doctor'" not in ddl.lower()
    assert "('patient', 'caregiver', 'admin')" in ddl


def test_phase3_migration_enforces_fks_constraints_and_rls() -> None:
    sql = MIGRATION_PATH.read_text(encoding="utf-8")

    # Foreign keys & UUID primary keys
    assert "REFERENCES auth.users(id) ON DELETE CASCADE" in sql
    assert "REFERENCES public.profiles(id) ON DELETE CASCADE" in sql
    assert "UNIQUE (patient_id, caregiver_id)" in sql
    assert "CHECK (patient_id <> caregiver_id)" in sql

    # RLS enabled on all three tables
    assert "ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;" in sql
    assert "ALTER TABLE public.patient_profiles ENABLE ROW LEVEL SECURITY;" in sql
    assert "ALTER TABLE public.caregiver_patient_links ENABLE ROW LEVEL SECURITY;" in sql

    # Separate admin policies & caregiver permission check
    assert "public.is_admin()" in sql
    assert "public.can_caregiver_view_patient" in sql
    assert "view_health_data = TRUE" in sql
    assert "status = 'approved'" in sql


def test_profile_schema_rejects_doctor_role() -> None:
    with pytest.raises(ValidationError):
        ProfileRead(
            id=uuid4(),
            full_name="Test User",
            email="test@example.com",
            role="doctor",  # type: ignore[arg-type]
            created_at="2026-12-14T00:00:00Z",  # type: ignore[arg-type]
            updated_at="2026-12-14T00:00:00Z",  # type: ignore[arg-type]
        )


def test_patient_profile_schema_validates_clinical_bounds() -> None:
    valid = PatientProfileUpdate(
        asthma_severity="moderate",
        height=168.5,
        personal_best_pef=450.0,
    )
    assert valid.personal_best_pef == 450.0

    with pytest.raises(ValidationError):
        PatientProfileUpdate(height=-10)

    with pytest.raises(ValidationError):
        PatientProfileUpdate(personal_best_pef=0)


def test_caregiver_link_schema_rejects_self_link() -> None:
    same_id = uuid4()
    with pytest.raises(ValidationError):
        CaregiverPatientLinkCreate(patient_id=same_id, caregiver_id=same_id)
