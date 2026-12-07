"""Repository for User persistence and lookup operations."""

from typing import Optional

from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.auth import normalize_email
from app.db.models.user import User


class UserRepository:
    """Encapsulates CRUD queries for User records."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def create(
        self,
        *,
        email: str,
        hashed_password: str,
        full_name: Optional[str] = None,
        is_active: bool = True,
    ) -> User:
        """Persist a new User with normalized email and explicit commit/rollback."""
        user = User(
            email=normalize_email(email),
            hashed_password=hashed_password,
            full_name=full_name,
            is_active=is_active,
        )
        try:
            self.db.add(user)
            self.db.commit()
            self.db.refresh(user)
            return user
        except SQLAlchemyError:
            self.db.rollback()
            raise

    def get_by_id(self, user_id: int) -> Optional[User]:
        """Return a User by primary key, or None if not found."""
        stmt = select(User).where(User.id == user_id)
        return self.db.scalar(stmt)

    def get_by_email(self, email: str) -> Optional[User]:
        """Return a User by normalized email address, or None if not found."""
        normalized = normalize_email(email)
        stmt = select(User).where(User.email == normalized)
        return self.db.scalar(stmt)
