"""FastAPI endpoints for authenticated user profile provisioning and management."""

from fastapi import APIRouter, Depends, Response, status

from app.core.security import (
    AuthenticatedUser,
    VerifiedAuthUser,
    get_current_user,
    get_verified_auth_user,
)
from app.db.supabase import create_user_supabase_client
from app.repositories.profile_repo import ProfileRepository
from app.schemas.profile import (
    ProfileCreate,
    ProfileProvisionResponse,
    ProfileRead,
    ProfileUpdate,
)
from app.services.profile_service import ProfileService

router = APIRouter(prefix="/profiles", tags=["Profiles"])


def get_provisioning_profile_service(
    auth_user: VerifiedAuthUser = Depends(get_verified_auth_user),
) -> ProfileService:
    """Service dependency using the verified Auth user's JWT (pre-profile check)."""
    user_client = create_user_supabase_client(auth_user.access_token)
    return ProfileService(ProfileRepository(user_client))


def get_profile_service(
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> ProfileService:
    """Service dependency for endpoints requiring an existing public.profiles row."""
    user_client = create_user_supabase_client(current_user.access_token)
    return ProfileService(ProfileRepository(user_client))


@router.post(
    "/me",
    response_model=ProfileProvisionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create or retrieve the authenticated user's profile",
    description=(
        "Provisions a public.profiles row for the verified Supabase Auth user "
        "with role 'patient' or 'caregiver'. If a profile already exists, returns "
        "it unchanged without overwriting its role or identity."
    ),
)
async def provision_my_profile(
    payload: ProfileCreate,
    response: Response,
    auth_user: VerifiedAuthUser = Depends(get_verified_auth_user),
    service: ProfileService = Depends(get_provisioning_profile_service),
) -> ProfileProvisionResponse:
    result, created = service.provision_profile(auth_user=auth_user, payload=payload)
    response.status_code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
    return result


@router.get(
    "/me",
    response_model=ProfileRead,
    summary="Get the authenticated user's profile",
    description="Retrieve the public.profiles record for the authenticated user.",
)
async def get_my_profile(
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: ProfileService = Depends(get_profile_service),
) -> ProfileRead:
    return service.get_my_profile(current_user=current_user)


@router.patch(
    "/me",
    response_model=ProfileRead,
    summary="Update the authenticated user's full name",
    description="Update only full_name for the authenticated user. Role changes are forbidden.",
)
async def update_my_profile(
    payload: ProfileUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: ProfileService = Depends(get_profile_service),
) -> ProfileRead:
    return service.update_my_profile(current_user=current_user, payload=payload)
