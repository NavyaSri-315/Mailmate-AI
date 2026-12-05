"""Database engine, session factory, and FastAPI dependency management."""

from typing import Any, Generator

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import get_settings
from app.db.base import Base
from app.db.models.email_draft import EmailDraft  # noqa: F401
from app.db.models.email_history import EmailHistory  # noqa: F401


def _enable_sqlite_foreign_keys(dbapi_connection: Any, _connection_record: Any) -> None:
    """Enforce SQLite foreign key constraints on every new connection."""
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


def normalize_database_url(database_url: str) -> str:
    """Convert legacy postgres:// URLs (e.g., Render) to postgresql:// for SQLAlchemy."""
    if database_url.startswith("postgres://"):
        return "postgresql://" + database_url[len("postgres://") :]
    return database_url


def create_db_engine(database_url: str) -> Engine:
    """Create a SQLAlchemy Engine with dialect-appropriate settings.

    Applies SQLite-specific thread and foreign-key configuration only when
    using a SQLite URL, keeping PostgreSQL URLs clean and portable.
    """
    normalized_url = normalize_database_url(database_url)
    is_sqlite = normalized_url.startswith("sqlite")
    kwargs: dict[str, Any] = {"pool_pre_ping": True}

    if is_sqlite:
        kwargs["connect_args"] = {"check_same_thread": False}
        if ":memory:" in normalized_url:
            kwargs["poolclass"] = StaticPool

    engine = create_engine(normalized_url, **kwargs)
    if is_sqlite:
        event.listen(engine, "connect", _enable_sqlite_foreign_keys)

    return engine


def create_session_factory(engine: Engine) -> sessionmaker[Session]:
    """Create a configured SQLAlchemy sessionmaker."""
    return sessionmaker(autocommit=False, autoflush=False, bind=engine)


def init_db(engine: Engine) -> None:
    """Create database tables if they do not exist."""
    Base.metadata.create_all(bind=engine)


_default_settings = get_settings()
default_engine = create_db_engine(_default_settings.database_url)
SessionLocal = create_session_factory(default_engine)


def get_db() -> Generator[Session, None, None]:
    """Provide a request-scoped database session with rollback on failure."""
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
