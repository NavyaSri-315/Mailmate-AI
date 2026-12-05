"""FastAPI dependency injection providers."""

from fastapi import Depends
from sqlalchemy.orm import Session

from app.ai.client import GroqClient
from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.repositories.draft_repository import DraftRepository
from app.repositories.history_repository import HistoryRepository
from app.services.draft_service import DraftService
from app.services.email_ai_service import EmailAIService


def get_draft_repository(db: Session = Depends(get_db)) -> DraftRepository:
    """Provide a DraftRepository bound to the current request's DB session."""
    return DraftRepository(db)


def get_history_repository(db: Session = Depends(get_db)) -> HistoryRepository:
    """Provide a HistoryRepository bound to the current request's DB session."""
    return HistoryRepository(db)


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
