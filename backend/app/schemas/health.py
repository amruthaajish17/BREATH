"""Pydantic response schemas for health endpoints."""

from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Schema returned by GET /api/v1/health."""

    status: Literal["healthy"] = "healthy"
    service: str
