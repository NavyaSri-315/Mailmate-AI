"""FastAPI dependency injection providers including JWT authentication."""

from typing import Optional

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.ai.client import GroqClient
from app.core.auth import decode_access_token
from app.core.config import Settings, get_settings
from app.core.exceptions import UnauthorizedError
from app.db.models.user import User
from app.db.session import get_db
from app.repositories.draft_repository import DraftRepository
from app.repositories.history_repository import HistoryRepository
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService
from app.services.draft_service import DraftService
from app.services.email_ai_service import EmailAIService

_bearer_scheme = HTTPBearer(auto_error=False)


def get_user_repository(db: Session = Depends(get_db)) -> UserRepository:
    """Provide a UserRepository bound to the current request's DB session."""
    return UserRepository(db)


def get_draft_repository(db: Session = Depends(get_db)) -> DraftRepository:
    """Provide a DraftRepository bound to the current request's DB session."""
    return DraftRepository(db)


def get_history_repository(db: Session = Depends(get_db)) -> HistoryRepository:
    """Provide a HistoryRepository bound to the current request's DB session."""
    return HistoryRepository(db)


def get_auth_service(
    user_repo: UserRepository = Depends(get_user_repository),
    settings: Settings = Depends(get_settings),
) -> AuthService:
    """Provide an AuthService with injected UserRepository and Settings."""
    return AuthService(user_repo=user_repo, settings=settings)


def get_draft_service(
    draft_repo: DraftRepository = Depends(get_draft_repository),
    history_repo: HistoryRepository = Depends(get_history_repository),
) -> DraftService:
    """Provide a DraftService with injected repositories."""
    return DraftService(draft_repo=draft_repo, history_repo=history_repo)


def get_groq_client(settings: Settings = Depends(get_settings)) -> GroqClient:
    """Provide a configured GroqClient instance."""
    return GroqClient(settings=settings)


def get_email_ai_service(
    groq_client: GroqClient = Depends(get_groq_client),
    history_repo: HistoryRepository = Depends(get_history_repository),
    draft_repo: DraftRepository = Depends(get_draft_repository),
) -> EmailAIService:
    """Provide an EmailAIService with injected AI client and repositories."""
    return EmailAIService(
        groq_client=groq_client,
        history_repo=history_repo,
        draft_repo=draft_repo,
    )


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer_scheme),
    user_repo: UserRepository = Depends(get_user_repository),
    settings: Settings = Depends(get_settings),
) -> User:
    """Validate Bearer JWT and return the authenticated active User."""
    if credentials is None or not credentials.credentials:
        raise UnauthorizedError("Authentication required.")

    subject = decode_access_token(credentials.credentials, settings)
    try:
        user_id = int(subject)
    except ValueError as exc:
        raise UnauthorizedError("Invalid authentication token.") from exc

    user = user_repo.get_by_id(user_id)
    if user is None or not user.is_active:
        raise UnauthorizedError("Invalid or inactive user account.")

    return user
