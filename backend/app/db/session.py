"""Database engine, session factory, safe legacy migration, and FastAPI dependency."""

import secrets
from typing import Any, Generator

from sqlalchemy import Engine, create_engine, event, inspect, text
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.auth import hash_password
from app.core.config import get_settings
from app.core.logging import get_logger
from app.db.base import Base, utc_now
from app.db.models.email_draft import EmailDraft  # noqa: F401
from app.db.models.email_history import EmailHistory  # noqa: F401
from app.db.models.user import User

logger = get_logger(__name__)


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
    """Create a SQLAlchemy Engine with dialect-appropriate settings."""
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


def _get_or_create_legacy_user_id(session: Session) -> int:
    """Return or create an inactive legacy owner account for pre-auth rows."""
    legacy_email = "legacy@mailmate.local"
    existing = session.query(User).filter(User.email == legacy_email).first()
    if existing is not None:
        return existing.id

    legacy_user = User(
        email=legacy_email,
        full_name="Legacy Migrated Data",
        hashed_password=hash_password(secrets.token_urlsafe(32)),
        is_active=False,
        created_at=utc_now(),
        updated_at=utc_now(),
    )
    session.add(legacy_user)
    session.commit()
    session.refresh(legacy_user)
    return legacy_user.id


def _migrate_legacy_sqlite_tables(engine: Engine) -> None:
    """Safely add non-nullable user_id to pre-auth SQLite tables without data loss."""
    inspector = inspect(engine)
    draft_cols = (
        {col["name"] for col in inspector.get_columns("email_drafts")}
        if inspector.has_table("email_drafts")
        else set()
    )
    history_cols = (
        {col["name"] for col in inspector.get_columns("email_history")}
        if inspector.has_table("email_history")
        else set()
    )

    needs_drafts = bool(draft_cols) and "user_id" not in draft_cols
    needs_history = bool(history_cols) and "user_id" not in history_cols
    if not needs_drafts and not needs_history:
        return

    SessionMaker = create_session_factory(engine)
    with SessionMaker() as session:
        legacy_user_id = _get_or_create_legacy_user_id(session)

    with engine.begin() as conn:
        conn.execute(text("PRAGMA foreign_keys=OFF"))

        if needs_drafts:
            conn.execute(
                text(
                    """
                    CREATE TABLE email_drafts_new (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                        title VARCHAR(255),
                        subject VARCHAR(500),
                        body TEXT NOT NULL,
                        recipient VARCHAR(255),
                        tone VARCHAR(50),
                        category VARCHAR(50),
                        status VARCHAR(30) NOT NULL DEFAULT 'draft',
                        created_at DATETIME NOT NULL,
                        updated_at DATETIME NOT NULL
                    )
                    """
                )
            )
            conn.execute(
                text(
                    """
                    INSERT INTO email_drafts_new
                        (id, user_id, title, subject, body, recipient, tone, category, status, created_at, updated_at)
                    SELECT
                        id, :legacy_user_id, title, subject, body, recipient, tone, category, status, created_at, updated_at
                    FROM email_drafts
                    """
                ),
                {"legacy_user_id": legacy_user_id},
            )
            conn.execute(text("DROP TABLE email_drafts"))
            conn.execute(text("ALTER TABLE email_drafts_new RENAME TO email_drafts"))
            conn.execute(
                text("CREATE INDEX ix_email_drafts_user_id ON email_drafts (user_id)")
            )
            logger.info("Migrated legacy email_drafts rows to user_id=%s", legacy_user_id)

        if needs_history:
            conn.execute(
                text(
                    """
                    CREATE TABLE email_history_new (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                        draft_id INTEGER REFERENCES email_drafts(id) ON DELETE SET NULL,
                        operation VARCHAR(50) NOT NULL,
                        input_text TEXT NOT NULL,
                        output_text TEXT NOT NULL,
                        model_used VARCHAR(100) NOT NULL,
                        metadata_json TEXT,
                        created_at DATETIME NOT NULL
                    )
                    """
                )
            )
            conn.execute(
                text(
                    """
                    INSERT INTO email_history_new
                        (id, user_id, draft_id, operation, input_text, output_text, model_used, metadata_json, created_at)
                    SELECT
                        id, :legacy_user_id, draft_id, operation, input_text, output_text, model_used, metadata_json, created_at
                    FROM email_history
                    """
                ),
                {"legacy_user_id": legacy_user_id},
            )
            conn.execute(text("DROP TABLE email_history"))
            conn.execute(text("ALTER TABLE email_history_new RENAME TO email_history"))
            conn.execute(
                text("CREATE INDEX ix_email_history_user_id ON email_history (user_id)")
            )
            conn.execute(
                text("CREATE INDEX ix_email_history_draft_id ON email_history (draft_id)")
            )
            logger.info("Migrated legacy email_history rows to user_id=%s", legacy_user_id)

        conn.execute(text("PRAGMA foreign_keys=ON"))


def init_db(engine: Engine) -> None:
    """Create database tables and safely migrate legacy pre-auth SQLite schemas."""
    Base.metadata.create_all(bind=engine)
    if engine.dialect.name == "sqlite":
        _migrate_legacy_sqlite_tables(engine)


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
