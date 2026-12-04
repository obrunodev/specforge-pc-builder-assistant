from fastapi import APIRouter
from pydantic import BaseModel

from app.contract import CONTRACT_VERSION
from app.core.config import get_settings

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    """Response model for the health check endpoint."""

    status: str
    version: str
    contract_version: str


@router.get("/health", response_model=HealthResponse, summary="Health check")
def health_check() -> HealthResponse:
    """Return service status, application version, and contract version."""
    settings = get_settings()
    return HealthResponse(
        status="ok",
        version=settings.app_version,
        contract_version=CONTRACT_VERSION,
    )
