"""Business logic for user registration, login, and token issuance."""

from sqlalchemy.exc import IntegrityError

from app.core.auth import create_access_token, hash_password, verify_password
from app.core.config import Settings
from app.core.exceptions import ConflictError, UnauthorizedError
from app.core.logging import get_logger
from app.db.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.auth import (
    AuthTokenResponse,
    LoginRequest,
    RegisterRequest,
    UserResponse,
)

logger = get_logger(__name__)


class AuthService:
    """Coordinates user account creation and JWT authentication."""

    def __init__(self, user_repo: UserRepository, settings: Settings) -> None:
        self.user_repo = user_repo
        self.settings = settings

    def register(self, payload: RegisterRequest) -> AuthTokenResponse:
        """Register a new user account and return an access token."""
        if self.user_repo.get_by_email(payload.email) is not None:
            raise ConflictError("An account with this email already exists.")

        hashed = hash_password(payload.password)
        try:
            user = self.user_repo.create(
                email=payload.email,
                hashed_password=hashed,
                full_name=payload.full_name,
            )
        except IntegrityError as exc:
            raise ConflictError("An account with this email already exists.") from exc

        token = create_access_token(subject=str(user.id), settings=self.settings)
        logger.info("Registered new user id=%s", user.id)
        return AuthTokenResponse(
            access_token=token,
            user=UserResponse.model_validate(user),
        )

    def login(self, payload: LoginRequest) -> AuthTokenResponse:
        """Authenticate user credentials and issue a JWT access token."""
        user = self.user_repo.get_by_email(payload.email)
        if user is None or not verify_password(payload.password, user.hashed_password):
            raise UnauthorizedError("Invalid email or password.")

        if not user.is_active:
            raise UnauthorizedError("User account is inactive.")

        token = create_access_token(subject=str(user.id), settings=self.settings)
        logger.info("User authenticated id=%s", user.id)
        return AuthTokenResponse(
            access_token=token,
            user=UserResponse.model_validate(user),
        )

    @staticmethod
    def get_profile(user: User) -> UserResponse:
        """Serialize the authenticated user's public profile."""
        return UserResponse.model_validate(user)
