"""Authentication REST API routes (/api/v1/auth/*)."""

from fastapi import APIRouter, Depends, status

from app.api.deps import get_auth_service, get_current_user
from app.db.models.user import User
from app.schemas.auth import (
    AuthTokenResponse,
    LoginRequest,
    RegisterRequest,
    UserResponse,
)
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=AuthTokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register User",
    description="Create a new user account and return an access token.",
)
def register_user(
    payload: RegisterRequest,
    service: AuthService = Depends(get_auth_service),
) -> AuthTokenResponse:
    """Register a new user."""
    return service.register(payload)


@router.post(
    "/login",
    response_model=AuthTokenResponse,
    summary="Login User",
    description="Authenticate with email and password to receive a JWT access token.",
)
def login_user(
    payload: LoginRequest,
    service: AuthService = Depends(get_auth_service),
) -> AuthTokenResponse:
    """Authenticate user credentials."""
    return service.login(payload)


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get Current User",
    description="Return the currently authenticated user's profile.",
)
def get_me(
    current_user: User = Depends(get_current_user),
    service: AuthService = Depends(get_auth_service),
) -> UserResponse:
    """Return authenticated user profile."""
    return service.get_profile(current_user)
