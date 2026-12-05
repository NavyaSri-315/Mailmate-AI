"""Health check endpoint for monitoring and readiness probes."""

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.common import HealthResponse

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Health Check",
    description="Verify that the Mailmate-AI backend service is running.",
)
def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return service health metadata."""
    return HealthResponse(
        status="healthy",
        app_name=settings.app_name,
        environment=settings.app_env,
        version=settings.app_version,
    )
