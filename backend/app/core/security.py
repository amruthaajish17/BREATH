"""Authentication and device security utilities for the BREATH backend."""

from dataclasses import dataclass
import hashlib
import hmac
import logging
import secrets
from uuid import UUID

from fastapi import Depends, HTTPException, Security, status
from fastapi.security import APIKeyHeader, HTTPAuthorizationCredentials, HTTPBearer
from supabase import Client

from app.db.supabase import create_user_supabase_client, require_supabase_client

logger = logging.getLogger("breath.backend.security")

bearer_scheme = HTTPBearer(auto_error=False)
device_id_header = APIKeyHeader(name="X-Device-ID", auto_error=False)
device_secret_header = APIKeyHeader(name="X-Device-Secret", auto_error=False)


@dataclass(frozen=True)
class VerifiedAuthUser:
    """Verified Supabase Auth user identity prior to public.profiles lookup."""

    id: UUID
    email: str | None
    access_token: str


@dataclass(frozen=True)
class AuthenticatedUser:
    """Verified Supabase Auth user and profile role."""

    id: UUID
    email: str | None
    role: str
    access_token: str


@dataclass(frozen=True)
class AuthenticatedDevice:
    """Verified ESP32 sensor device bound to an authoritative patient_id."""

    id: UUID
    patient_id: UUID
    device_name: str
    device_identifier: str
    is_active: bool
    secret_hash: str


def generate_device_secret() -> str:
    """Generate a high-entropy random secret for an ESP32 device."""
    return secrets.token_urlsafe(32)


def hash_device_secret(secret: str) -> str:
    """Compute a 64-character SHA-256 hex digest of a device secret."""
    return hashlib.sha256(secret.encode("utf-8")).hexdigest()


def verify_device_secret(secret: str, expected_hash: str) -> bool:
    """Constant-time verification of a plaintext device secret against its stored hash."""
    return hmac.compare_digest(hash_device_secret(secret), expected_hash)


def get_verified_auth_user(
    credentials: HTTPAuthorizationCredentials | None = Security(bearer_scheme),
    supabase: Client = Depends(require_supabase_client),
) -> VerifiedAuthUser:
    """Validate a Supabase Auth Bearer JWT without requiring a public.profiles row."""
    if credentials is None or not credentials.credentials.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials.strip()
    try:
        auth_response = supabase.auth.get_user(token)
        user = getattr(auth_response, "user", None)
        if user is None or not getattr(user, "id", None):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired authentication token.",
                headers={"WWW-Authenticate": "Bearer"},
            )
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning("Token verification failed (%s).", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    return VerifiedAuthUser(
        id=UUID(str(user.id)),
        email=getattr(user, "email", None),
        access_token=token,
    )


def get_current_user(
    auth_user: VerifiedAuthUser = Depends(get_verified_auth_user),
) -> AuthenticatedUser:
    """Load the verified user's profile and role from public.profiles."""
    user_client = create_user_supabase_client(auth_user.access_token)
    profile_resp = (
        user_client.table("profiles")
        .select("id, email, role")
        .eq("id", str(auth_user.id))
        .limit(1)
        .execute()
    )
    rows = profile_resp.data or []
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User profile does not exist.",
        )

    profile = rows[0]
    return AuthenticatedUser(
        id=UUID(str(profile["id"])),
        email=profile.get("email"),
        role=str(profile["role"]),
        access_token=auth_user.access_token,
    )


def get_current_patient(
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> AuthenticatedUser:
    """Restrict access strictly to users with role = 'patient'."""
    if current_user.role != "patient":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only patient accounts can access this resource.",
        )
    return current_user


def get_current_device(
    device_identifier: str | None = Security(device_id_header),
    device_secret: str | None = Security(device_secret_header),
    supabase: Client = Depends(require_supabase_client),
) -> AuthenticatedDevice:
    """
    Authenticate an ESP32 device using X-Device-ID and X-Device-Secret headers.

    Verifies the hashed secret via Supabase RPC without exposing device_secret_hash,
    checks that the device is active, and derives patient_id from the database record.
    """
    if not device_identifier or not device_identifier.strip() or not device_secret or not device_secret.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing device authentication headers (X-Device-ID, X-Device-Secret).",
        )

    clean_identifier = device_identifier.strip()
    secret_hash = hash_device_secret(device_secret.strip())

    try:
        rpc_resp = supabase.rpc(
            "authenticate_sensor_device",
            {
                "p_device_identifier": clean_identifier,
                "p_device_secret_hash": secret_hash,
            },
        ).execute()
    except Exception as exc:
        logger.warning("Device authentication RPC error (%s).", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to verify device credentials.",
        ) from exc

    rows = rpc_resp.data or []
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid device credentials.",
        )

    device = rows[0]
    if not device.get("is_active", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Sensor device is inactive.",
        )

    return AuthenticatedDevice(
        id=UUID(str(device["id"])),
        patient_id=UUID(str(device["patient_id"])),
        device_name=str(device["device_name"]),
        device_identifier=str(device["device_identifier"]),
        is_active=bool(device["is_active"]),
        secret_hash=secret_hash,
    )
