"""Business logic for user profile provisioning and management."""

import logging

from fastapi import HTTPException, status

from app.core.security import AuthenticatedUser, VerifiedAuthUser
from app.repositories.profile_repo import ProfileRepository
from app.schemas.profile import (
    ProfileCreate,
    ProfileProvisionResponse,
    ProfileRead,
    ProfileUpdate,
)

logger = logging.getLogger("breath.backend.profiles")


class ProfileService:
    """Handles safe profile provisioning, retrieval, and full_name updates."""

    def __init__(self, repository: ProfileRepository) -> None:
        self._repo = repository

    def provision_profile(
        self,
        auth_user: VerifiedAuthUser,
        payload: ProfileCreate,
    ) -> tuple[ProfileProvisionResponse, bool]:
        """
        Create the authenticated user's profile if it does not exist.

        If a profile already exists for auth_user.id, return it unchanged
        without overwriting role, email, or full_name.
        """
        existing = self._repo.get_by_id(auth_user.id)
        if existing is not None:
            return (
                ProfileProvisionResponse(created=False, profile=ProfileRead(**existing)),
                False,
            )

        if not auth_user.email or not auth_user.email.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Verified email address is required to create a profile.",
            )

        try:
            row = self._repo.create_profile(
                user_id=auth_user.id,
                full_name=payload.full_name,
                email=auth_user.email.strip(),
                role=payload.role,
            )
        except Exception as exc:
            message = str(exc).lower()
            if "duplicate" in message or "unique" in message or "23505" in message:
                race_existing = self._repo.get_by_id(auth_user.id)
                if race_existing is not None:
                    return (
                        ProfileProvisionResponse(
                            created=False,
                            profile=ProfileRead(**race_existing),
                        ),
                        False,
                    )
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="A profile with this email already exists.",
                ) from exc
            logger.warning("Failed to provision profile (%s).", type(exc).__name__)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to create user profile.",
            ) from exc

        return (
            ProfileProvisionResponse(created=True, profile=ProfileRead(**row)),
            True,
        )

    def get_my_profile(self, current_user: AuthenticatedUser) -> ProfileRead:
        """Retrieve the authenticated user's profile."""
        row = self._repo.get_by_id(current_user.id)
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User profile not found.",
            )
        return ProfileRead(**row)

    def update_my_profile(
        self,
        current_user: AuthenticatedUser,
        payload: ProfileUpdate,
    ) -> ProfileRead:
        """Update only the authenticated user's full_name."""
        row = self._repo.update_full_name(
            user_id=current_user.id,
            full_name=payload.full_name,
        )
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User profile not found.",
            )
        return ProfileRead(**row)
