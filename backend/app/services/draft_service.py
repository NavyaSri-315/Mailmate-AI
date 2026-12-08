"""Business logic for user-scoped email drafts and operation history."""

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
    """Coordinates user-scoped draft CRUD operations and history queries."""

    def __init__(
        self,
        draft_repo: DraftRepository,
        history_repo: HistoryRepository,
    ) -> None:
        self.draft_repo = draft_repo
        self.history_repo = history_repo

    def create_draft(self, *, user_id: int, payload: DraftCreate) -> DraftResponse:
        """Create and return a new email draft owned by user_id."""
        draft = self.draft_repo.create(
            user_id=user_id,
            title=payload.title,
            subject=payload.subject,
            body=payload.body,
            recipient=payload.recipient,
            tone=payload.tone,
            category=payload.category,
            status=payload.status,
        )
        return DraftResponse.model_validate(draft)

    def get_draft(self, *, user_id: int, draft_id: int) -> DraftResponse:
        """Retrieve a draft owned by user_id or raise NotFoundError."""
        draft = self.draft_repo.get_by_id_for_user(draft_id, user_id)
        if draft is None:
            raise NotFoundError(f"Draft with id {draft_id} not found.")
        return DraftResponse.model_validate(draft)

    def list_drafts(
        self, *, user_id: int, skip: int = 0, limit: int = 20
    ) -> DraftListResponse:
        """Return paginated drafts owned by user_id and total matching count."""
        drafts = self.draft_repo.list_all_for_user(
            user_id=user_id, skip=skip, limit=limit
        )
        total_count = self.draft_repo.count_all_for_user(user_id=user_id)
        return DraftListResponse(
            items=[DraftResponse.model_validate(d) for d in drafts],
            skip=skip,
            limit=limit,
            count=total_count,
        )

    def update_draft(
        self, *, user_id: int, draft_id: int, payload: DraftUpdate
    ) -> DraftResponse:
        """Partially update an existing draft owned by user_id."""
        updates = payload.model_dump(exclude_unset=True)
        if not updates:
            raise BadRequestError("No fields provided for update.")

        draft = self.draft_repo.get_by_id_for_user(draft_id, user_id)
        if draft is None:
            raise NotFoundError(f"Draft with id {draft_id} not found.")

        updated = self.draft_repo.update(draft, updates)
        return DraftResponse.model_validate(updated)

    def delete_draft(self, *, user_id: int, draft_id: int) -> None:
        """Delete a draft owned by user_id or raise NotFoundError."""
        draft = self.draft_repo.get_by_id_for_user(draft_id, user_id)
        if draft is None:
            raise NotFoundError(f"Draft with id {draft_id} not found.")
        self.draft_repo.delete(draft)

    def list_history(
        self,
        *,
        user_id: int,
        history_id: Optional[int] = None,
        draft_id: Optional[int] = None,
        skip: int = 0,
        limit: int = 20,
    ) -> HistoryListResponse:
        """Return paginated email operation history owned by user_id."""
        entries = self.history_repo.list_all_for_user(
            user_id=user_id,
            history_id=history_id,
            draft_id=draft_id,
            skip=skip,
            limit=limit,
        )
        total_count = self.history_repo.count_all_for_user(
            user_id=user_id, history_id=history_id, draft_id=draft_id
        )
        return HistoryListResponse(
            items=[HistoryResponse.model_validate(e) for e in entries],
            skip=skip,
            limit=limit,
            count=total_count,
        )

    def delete_history(self, *, user_id: int, history_id: int) -> None:
        """Delete a single history entry owned by user_id or raise NotFoundError."""
        entry = self.history_repo.get_by_id_for_user(history_id, user_id)
        if entry is None:
            raise NotFoundError(f"History entry with id {history_id} not found.")
        self.history_repo.delete(entry)
