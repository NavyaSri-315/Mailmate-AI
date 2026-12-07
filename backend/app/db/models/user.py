"""User ORM model for authentication and data ownership."""

from datetime import datetime
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import Boolean, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, UTCDateTime, utc_now

if TYPE_CHECKING:
    from app.db.models.email_draft import EmailDraft
    from app.db.models.email_history import EmailHistory


class User(Base):
    """Registered application user."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False, index=True
    )
    full_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(
        UTCDateTime, nullable=False, default=utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        UTCDateTime, nullable=False, default=utc_now, onupdate=utc_now
    )

    drafts: Mapped[List["EmailDraft"]] = relationship(
        "EmailDraft",
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    history_entries: Mapped[List["EmailHistory"]] = relationship(
        "EmailHistory",
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
