"""Unit tests for DraftService business logic."""

import pytest
from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError, NotFoundError
from app.repositories.draft_repository import DraftRepository
from app.repositories.history_repository import HistoryRepository
from app.schemas.draft import DraftCreate, DraftUpdate
from app.services.draft_service import DraftService


def _build_service(db_session: Session) -> DraftService:
    return DraftService(
        draft_repo=DraftRepository(db_session),
        history_repo=HistoryRepository(db_session),
    )


def test_service_create_and_get_draft(db_session: Session) -> None:
    """DraftService creates a draft and returns a DraftResponse."""
    service = _build_service(db_session)
    created = service.create_draft(
        DraftCreate(title="Intro", subject="Hello", body="  Body content  ")
    )

    assert created.id >= 1
    assert created.body == "Body content"
    fetched = service.get_draft(created.id)
    assert fetched.id == created.id


def test_service_get_missing_draft_raises_not_found(db_session: Session) -> None:
    """Getting a nonexistent draft raises NotFoundError."""
    service = _build_service(db_session)
    with pytest.raises(NotFoundError):
        service.get_draft(99999)


def test_service_update_empty_payload_raises_bad_request(
    db_session: Session,
) -> None:
    """Updating with no fields provided raises BadRequestError."""
    service = _build_service(db_session)
    created = service.create_draft(DraftCreate(body="Original body"))

    with pytest.raises(BadRequestError):
        service.update_draft(created.id, DraftUpdate())


def test_service_list_drafts_returns_total_count(db_session: Session) -> None:
    """list_drafts returns total count across all records, not just page size."""
    service = _build_service(db_session)
    service.create_draft(DraftCreate(body="Draft 1"))
    service.create_draft(DraftCreate(body="Draft 2"))
    service.create_draft(DraftCreate(body="Draft 3"))

    page = service.list_drafts(skip=0, limit=2)
    assert len(page.items) == 2
    assert page.count == 3
    assert page.skip == 0
    assert page.limit == 2


def test_service_delete_missing_draft_raises_not_found(db_session: Session) -> None:
    """Deleting a nonexistent draft raises NotFoundError."""
    service = _build_service(db_session)
    with pytest.raises(NotFoundError):
        service.delete_draft(99999)
