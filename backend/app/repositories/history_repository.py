"""Repository for user-scoped EmailHistory persistence operations."""

from typing import List, Optional

from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.models.email_history import EmailHistory


class HistoryRepository:
    """Encapsulates persistence and queries for EmailHistory records scoped to a user."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def create(
        self,
        *,
        user_id: int,
        operation: str,
        input_text: str,
        output_text: str,
        model_used: str,
        draft_id: Optional[int] = None,
        metadata_json: Optional[str] = None,
    ) -> EmailHistory:
        """Persist a new EmailHistory entry owned by user_id."""
        entry = EmailHistory(
            user_id=user_id,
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

    def get_by_id_for_user(
        self, history_id: int, user_id: int
    ) -> Optional[EmailHistory]:
        """Return an EmailHistory entry only if it belongs to user_id."""
        stmt = select(EmailHistory).where(
            EmailHistory.id == history_id,
            EmailHistory.user_id == user_id,
        )
        return self.db.scalar(stmt)

    def list_all_for_user(
        self,
        *,
        user_id: int,
        history_id: Optional[int] = None,
        draft_id: Optional[int] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> List[EmailHistory]:
        """Return paginated EmailHistory entries owned by user_id."""
        stmt = select(EmailHistory).where(EmailHistory.user_id == user_id)
        if history_id is not None:
            stmt = stmt.where(EmailHistory.id == history_id)
        if draft_id is not None:
            stmt = stmt.where(EmailHistory.draft_id == draft_id)
        stmt = (
            stmt.order_by(EmailHistory.created_at.desc(), EmailHistory.id.desc())
            .offset(skip)
            .limit(limit)
        )
        return list(self.db.scalars(stmt).all())

    def count_all_for_user(
        self,
        *,
        user_id: int,
        history_id: Optional[int] = None,
        draft_id: Optional[int] = None,
    ) -> int:
        """Return total number of matching EmailHistory records owned by user_id."""
        stmt = (
            select(func.count())
            .select_from(EmailHistory)
            .where(EmailHistory.user_id == user_id)
        )
        if history_id is not None:
            stmt = stmt.where(EmailHistory.id == history_id)
        if draft_id is not None:
            stmt = stmt.where(EmailHistory.draft_id == draft_id)
        return int(self.db.scalar(stmt) or 0)

    def update_output(
        self,
        entry: EmailHistory,
        *,
        output_text: str,
        metadata_json: Optional[str] = None,
    ) -> EmailHistory:
        """Update an existing EmailHistory entry's output and optional metadata."""
        entry.output_text = output_text
        if metadata_json is not None:
            entry.metadata_json = metadata_json
        try:
            self.db.add(entry)
            self.db.commit()
            self.db.refresh(entry)
            return entry
        except SQLAlchemyError:
            self.db.rollback()
            raise

    def delete(self, entry: EmailHistory) -> None:
        """Delete an EmailHistory entry and commit with rollback on failure."""
        try:
            self.db.delete(entry)
            self.db.commit()
        except SQLAlchemyError:
            self.db.rollback()
            raise
