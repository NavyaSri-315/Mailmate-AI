"""Repository for EmailHistory persistence operations."""

from typing import List, Optional

from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.models.email_history import EmailHistory


class HistoryRepository:
    """Encapsulates persistence and queries for EmailHistory records."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def create(
        self,
        *,
        operation: str,
        input_text: str,
        output_text: str,
        model_used: str,
        draft_id: Optional[int] = None,
        metadata_json: Optional[str] = None,
    ) -> EmailHistory:
        """Persist a new EmailHistory entry with explicit commit/rollback."""
        entry = EmailHistory(
            draft_id=draft_id,
            operation=operation,
            input_text=input_text,
            output_text=output_text,
            model_used=model_used,
            metadata_json=metadata_json,
        )
        try:
            self.db.add(entry)
            self.db.commit()
            self.db.refresh(entry)
            return entry
        except SQLAlchemyError:
            self.db.rollback()
            raise

    def get_by_id(self, history_id: int) -> Optional[EmailHistory]:
        """Return an EmailHistory entry by primary key, or None if not found."""
        stmt = select(EmailHistory).where(EmailHistory.id == history_id)
        return self.db.scalar(stmt)

    def list_all(
        self,
        *,
        draft_id: Optional[int] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> List[EmailHistory]:
        """Return paginated EmailHistory entries, optionally filtered by draft_id."""
        stmt = select(EmailHistory)
        if draft_id is not None:
            stmt = stmt.where(EmailHistory.draft_id == draft_id)
        stmt = (
            stmt.order_by(EmailHistory.created_at.desc(), EmailHistory.id.desc())
            .offset(skip)
            .limit(limit)
        )
        return list(self.db.scalars(stmt).all())

    def count_all(self, *, draft_id: Optional[int] = None) -> int:
        """Return total number of matching EmailHistory records."""
        stmt = select(func.count()).select_from(EmailHistory)
        if draft_id is not None:
            stmt = stmt.where(EmailHistory.draft_id == draft_id)
        return int(self.db.scalar(stmt) or 0)
