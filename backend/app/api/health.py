"""Health check endpoint for the BREATH backend."""

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.health import HealthResponse

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Service health check",
    description="Verify that the FastAPI backend process is running.",
)
async def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return service liveness without claiming unintegrated dependencies are healthy."""
    return HealthResponse(status="healthy", service=settings.app_name)
