"""Repository for EmailDraft persistence operations."""

from typing import Any, List, Optional

from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.models.email_draft import EmailDraft


class DraftRepository:
    """Encapsulates CRUD queries for EmailDraft records."""

    _UPDATABLE_FIELDS = {
        "title",
        "subject",
        "body",
        "recipient",
        "tone",
        "category",
        "status",
    }

    def __init__(self, db: Session) -> None:
        self.db = db

    def create(
        self,
        *,
        body: str,
        title: Optional[str] = None,
        subject: Optional[str] = None,
        recipient: Optional[str] = None,
        tone: Optional[str] = None,
        category: Optional[str] = None,
        status: str = "draft",
    ) -> EmailDraft:
        """Persist a new EmailDraft with explicit commit/rollback."""
        draft = EmailDraft(
            title=title,
            subject=subject,
            body=body,
            recipient=recipient,
            tone=tone,
            category=category,
            status=status,
        )
        try:
            self.db.add(draft)
            self.db.commit()
            self.db.refresh(draft)
            return draft
        except SQLAlchemyError:
            self.db.rollback()
            raise

    def get_by_id(self, draft_id: int) -> Optional[EmailDraft]:
        """Return an EmailDraft by primary key, or None if not found."""
        stmt = select(EmailDraft).where(EmailDraft.id == draft_id)
        return self.db.scalar(stmt)

    def list_all(self, *, skip: int = 0, limit: int = 50) -> List[EmailDraft]:
        """Return paginated EmailDraft records ordered by newest first."""
        stmt = (
            select(EmailDraft)
            .order_by(EmailDraft.created_at.desc(), EmailDraft.id.desc())
            .offset(skip)
            .limit(limit)
        )
        return list(self.db.scalars(stmt).all())

    def count_all(self) -> int:
        """Return total number of EmailDraft records."""
        stmt = select(func.count()).select_from(EmailDraft)
        return int(self.db.scalar(stmt) or 0)

    def update(
        self, draft: EmailDraft, updates: dict[str, Any]
    ) -> EmailDraft:
        """Apply allowed field updates to an EmailDraft and commit."""
        for field, value in updates.items():
            if field in self._UPDATABLE_FIELDS:
                setattr(draft, field, value)
        try:
            self.db.add(draft)
            self.db.commit()
            self.db.refresh(draft)
            return draft
        except SQLAlchemyError:
            self.db.rollback()
            raise

    def delete(self, draft: EmailDraft) -> None:
        """Delete an EmailDraft and commit with rollback on failure."""
        try:
            self.db.delete(draft)
            self.db.commit()
        except SQLAlchemyError:
            self.db.rollback()
            raise
