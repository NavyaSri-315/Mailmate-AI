"""Shared response schemas used across API endpoints."""

from typing import Any, Dict, List, Optional

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Schema returned by the health check endpoint."""

    status: str
    app_name: str
    environment: str
    version: str


class ErrorResponse(BaseModel):
    """Uniform error response format returned by exception handlers."""

    error_code: str
    message: str
    details: Optional[List[Dict[str, Any]]] = None
