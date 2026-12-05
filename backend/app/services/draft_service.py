"""Business logic for managing email drafts and querying operation history."""

from typing import Optional

from app.core.exceptions import BadRequestError, NotFoundError
from app.repositories.draft_repository import DraftRepository
from app.repositories.history_repository import HistoryRepository
from app.schemas.draft import (
    DraftCreate,
    DraftListResponse,
    DraftResponse,
    DraftUpdate,
    HistoryListResponse,
    HistoryResponse,
)


class DraftService:
    """Coordinates draft CRUD operations and history queries."""

    def __init__(
        self,
        draft_repo: DraftRepository,
        history_repo: HistoryRepository,
    ) -> None:
        self.draft_repo = draft_repo
        self.history_repo = history_repo

    def create_draft(self, payload: DraftCreate) -> DraftResponse:
        """Create and return a new email draft."""
        draft = self.draft_repo.create(
            title=payload.title,
            subject=payload.subject,
            body=payload.body,
            recipient=payload.recipient,
            tone=payload.tone,
            category=payload.category,
            status=payload.status,
        )
        return DraftResponse.model_validate(draft)

    def get_draft(self, draft_id: int) -> DraftResponse:
        """Retrieve a draft by ID or raise NotFoundError."""
        draft = self.draft_repo.get_by_id(draft_id)
        if draft is None:
            raise NotFoundError(f"Draft with id {draft_id} not found.")
        return DraftResponse.model_validate(draft)

    def list_drafts(self, *, skip: int = 0, limit: int = 20) -> DraftListResponse:
        """Return paginated drafts and total matching record count."""
        drafts = self.draft_repo.list_all(skip=skip, limit=limit)
        total_count = self.draft_repo.count_all()
        return DraftListResponse(
            items=[DraftResponse.model_validate(d) for d in drafts],
            skip=skip,
            limit=limit,
            count=total_count,
        )

    def update_draft(self, draft_id: int, payload: DraftUpdate) -> DraftResponse:
        """Partially update an existing draft."""
        updates = payload.model_dump(exclude_unset=True)
        if not updates:
            raise BadRequestError("No fields provided for update.")

        draft = self.draft_repo.get_by_id(draft_id)
        if draft is None:
            raise NotFoundError(f"Draft with id {draft_id} not found.")

        updated = self.draft_repo.update(draft, updates)
        return DraftResponse.model_validate(updated)

    def delete_draft(self, draft_id: int) -> None:
        """Delete a draft by ID or raise NotFoundError."""
        draft = self.draft_repo.get_by_id(draft_id)
        if draft is None:
            raise NotFoundError(f"Draft with id {draft_id} not found.")
        self.draft_repo.delete(draft)

    def list_history(
        self,
        *,
        draft_id: Optional[int] = None,
        skip: int = 0,
        limit: int = 20,
    ) -> HistoryListResponse:
        """Return paginated email operation history and total matching count."""
        entries = self.history_repo.list_all(
            draft_id=draft_id, skip=skip, limit=limit
        )
        total_count = self.history_repo.count_all(draft_id=draft_id)
        return HistoryListResponse(
            items=[HistoryResponse.model_validate(e) for e in entries],
            skip=skip,
            limit=limit,
            count=total_count,
        )
