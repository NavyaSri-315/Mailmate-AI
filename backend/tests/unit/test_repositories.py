"""Unit tests for DraftRepository, HistoryRepository, FKs, UTC, and migration."""

from datetime import timezone
from unittest.mock import MagicMock

import pytest
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.db import session as db_session_module
from app.db.models.user import User
from app.repositories.draft_repository import DraftRepository
from app.repositories.history_repository import HistoryRepository


def test_sqlite_foreign_keys_are_enabled(db_session: Session) -> None:
    """PRAGMA foreign_keys should be ON (1) for SQLite sessions."""
    fk_status = db_session.execute(text("PRAGMA foreign_keys")).scalar()
    assert fk_status == 1


def test_create_and_get_draft_with_utc_timestamps(
    db_session: Session, test_user: User
) -> None:
    """Creating a draft persists fields and returns timezone-aware UTC timestamps."""
    repo = DraftRepository(db_session)
    draft = repo.create(
        user_id=test_user.id,
        title="Project Update",
        subject="Q4 Milestone",
        body="Hello team, here is our Q4 update.",
        recipient="team@example.com",
        tone="professional",
    )

    fetched = repo.get_by_id_for_user(draft.id, test_user.id)
    assert fetched is not None
    assert fetched.user_id == test_user.id
    assert fetched.title == "Project Update"
    assert fetched.status == "draft"
    assert fetched.created_at.tzinfo == timezone.utc
    assert fetched.updated_at.tzinfo == timezone.utc


def test_get_missing_draft_returns_none(
    db_session: Session, test_user: User
) -> None:
    """Querying a non-existent draft ID returns None."""
    repo = DraftRepository(db_session)
    assert repo.get_by_id_for_user(99999, test_user.id) is None


def test_list_drafts_pagination(db_session: Session, test_user: User) -> None:
    """list_all_for_user should respect skip and limit and return newest first."""
    repo = DraftRepository(db_session)
    d1 = repo.create(user_id=test_user.id, body="First")
    d2 = repo.create(user_id=test_user.id, body="Second")
    d3 = repo.create(user_id=test_user.id, body="Third")

    page1 = repo.list_all_for_user(user_id=test_user.id, skip=0, limit=2)
    page2 = repo.list_all_for_user(user_id=test_user.id, skip=2, limit=2)

    assert [d.id for d in page1] == [d3.id, d2.id]
    assert [d.id for d in page2] == [d1.id]


def test_update_draft_applies_allowed_fields_only(
    db_session: Session, test_user: User
) -> None:
    """update should modify allowed fields and ignore protected fields like id."""
    repo = DraftRepository(db_session)
    draft = repo.create(user_id=test_user.id, body="Initial body", subject="Old Subject")
    original_id = draft.id

    updated = repo.update(
        draft,
        {"id": 999, "subject": "New Subject", "body": "Updated body"},
    )

    assert updated.id == original_id
    assert updated.subject == "New Subject"
    assert updated.body == "Updated body"
    assert updated.updated_at.tzinfo == timezone.utc


def test_history_creation_and_filtering(
    db_session: Session, test_user: User
) -> None:
    """HistoryRepository should store standalone and draft-linked entries."""
    draft_repo = DraftRepository(db_session)
    history_repo = HistoryRepository(db_session)

    draft = draft_repo.create(user_id=test_user.id, body="Draft body")
    standalone = history_repo.create(
        user_id=test_user.id,
        operation="summarize",
        input_text="Long email...",
        output_text="Short summary.",
        model_used="openai/gpt-oss-20b",
    )
    linked = history_repo.create(
        user_id=test_user.id,
        draft_id=draft.id,
        operation="generate",
        input_text="Write a follow-up",
        output_text="Dear Alex...",
        model_used="openai/gpt-oss-20b",
        metadata_json='{"tone": "professional"}',
    )

    assert standalone.draft_id is None
    assert standalone.created_at.tzinfo == timezone.utc
    assert len(history_repo.list_all_for_user(user_id=test_user.id)) == 2
    assert [
        h.id for h in history_repo.list_all_for_user(user_id=test_user.id, draft_id=draft.id)
    ] == [linked.id]


def test_invalid_foreign_key_raises_integrity_error_and_rolls_back(
    db_session: Session, test_user: User
) -> None:
    """Inserting history with nonexistent draft_id must fail and roll back cleanly."""
    history_repo = HistoryRepository(db_session)

    with pytest.raises(IntegrityError):
        history_repo.create(
            user_id=test_user.id,
            draft_id=99999,
            operation="rewrite",
            input_text="Hello",
            output_text="Hi there",
            model_used="test-model",
        )

    assert history_repo.list_all_for_user(user_id=test_user.id) == []


def test_deleting_draft_sets_history_draft_id_to_null(
    db_session: Session, test_user: User
) -> None:
    """Deleting a draft must trigger ON DELETE SET NULL on linked history rows."""
    draft_repo = DraftRepository(db_session)
    history_repo = HistoryRepository(db_session)

    draft = draft_repo.create(user_id=test_user.id, body="Temporary draft")
    history = history_repo.create(
        user_id=test_user.id,
        draft_id=draft.id,
        operation="improve",
        input_text="Bad grammer",
        output_text="Good grammar",
        model_used="test-model",
    )

    draft_repo.delete(draft)
    db_session.expire_all()

    assert draft_repo.get_by_id_for_user(draft.id, test_user.id) is None
    preserved_history = history_repo.get_by_id_for_user(history.id, test_user.id)
    assert preserved_history is not None
    assert preserved_history.draft_id is None


def test_repository_write_failures_trigger_rollback(
    db_session: Session, test_user: User
) -> None:
    """SQLAlchemyError during commit must roll back in DraftRepository & HistoryRepository."""
    draft_repo = DraftRepository(db_session)
    draft = draft_repo.create(user_id=test_user.id, body="Persisted draft")

    original_commit = db_session.commit
    rollback_spy = MagicMock(wraps=db_session.rollback)
    db_session.rollback = rollback_spy  # type: ignore[method-assign]
    db_session.commit = MagicMock(side_effect=SQLAlchemyError("disk I/O error"))  # type: ignore[method-assign]

    try:
        with pytest.raises(SQLAlchemyError):
            draft_repo.create(user_id=test_user.id, body="Should fail")
        with pytest.raises(SQLAlchemyError):
            draft_repo.update(draft, {"body": "Should fail"})
        with pytest.raises(SQLAlchemyError):
            draft_repo.delete(draft)
        with pytest.raises(SQLAlchemyError):
            HistoryRepository(db_session).create(
                user_id=test_user.id,
                operation="generate",
                input_text="in",
                output_text="out",
                model_used="m",
            )
        assert rollback_spy.call_count == 4
    finally:
        db_session.commit = original_commit  # type: ignore[method-assign]


def test_get_db_rolls_back_and_closes_on_exception(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """get_db() generator must rollback and close the session when an error occurs."""
    mock_session = MagicMock()
    monkeypatch.setattr(db_session_module, "SessionLocal", lambda: mock_session)

    gen = db_session_module.get_db()
    yielded = next(gen)
    assert yielded is mock_session

    with pytest.raises(RuntimeError, match="boom"):
        gen.throw(RuntimeError("boom"))

    mock_session.rollback.assert_called_once()
    mock_session.close.assert_called_once()


def test_legacy_sqlite_migration_preserves_existing_rows() -> None:
    """init_db must safely migrate pre-auth tables without discarding data."""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    with engine.begin() as conn:
        conn.execute(
            text(
                """
                CREATE TABLE email_drafts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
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
                CREATE TABLE email_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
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
                INSERT INTO email_drafts (id, body, status, created_at, updated_at)
                VALUES (1, 'Legacy draft body', 'draft', '2026-01-01 00:00:00', '2026-01-01 00:00:00')
                """
            )
        )
        conn.execute(
            text(
                """
                INSERT INTO email_history (id, draft_id, operation, input_text, output_text, model_used, created_at)
                VALUES (1, 1, 'generate', 'in', 'out', 'm', '2026-01-01 00:00:00')
                """
            )
        )

    db_session_module.init_db(engine)

    inspector = inspect(engine)
    assert "user_id" in {c["name"] for c in inspector.get_columns("email_drafts")}
    assert "user_id" in {c["name"] for c in inspector.get_columns("email_history")}

    with engine.connect() as conn:
        draft_row = conn.execute(text("SELECT body, user_id FROM email_drafts WHERE id = 1")).first()
        hist_row = conn.execute(text("SELECT operation, user_id FROM email_history WHERE id = 1")).first()
        assert draft_row is not None and draft_row[0] == "Legacy draft body"
        assert hist_row is not None and hist_row[0] == "generate"
        assert draft_row[1] == hist_row[1]

    engine.dispose()
