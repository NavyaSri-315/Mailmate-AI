"""REST API routes for user-scoped email drafts and operation history."""

from typing import Optional

from fastapi import APIRouter, Depends, Path, Query, status

from app.api.deps import get_current_user, get_draft_service
from app.db.models.user import User
from app.schemas.draft import (
    DraftCreate,
    DraftListResponse,
    DraftResponse,
    DraftUpdate,
    HistoryListResponse,
)
from app.services.draft_service import DraftService

router = APIRouter(tags=["Drafts & History"])


@router.post(
    "/drafts",
    response_model=DraftResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create Email Draft",
    description="Create and persist a new email draft for the authenticated user.",
)
def create_draft(
    payload: DraftCreate,
    current_user: User = Depends(get_current_user),
    service: DraftService = Depends(get_draft_service),
) -> DraftResponse:
    """Create a new email draft."""
    return service.create_draft(user_id=current_user.id, payload=payload)


@router.get(
    "/drafts",
    response_model=DraftListResponse,
    summary="List Email Drafts",
    description="Retrieve paginated saved email drafts for the authenticated user.",
)
def list_drafts(
    skip: int = Query(default=0, ge=0, description="Number of records to skip."),
    limit: int = Query(
        default=20, ge=1, le=100, description="Maximum records to return."
    ),
    current_user: User = Depends(get_current_user),
    service: DraftService = Depends(get_draft_service),
) -> DraftListResponse:
    """List saved email drafts with pagination."""
    return service.list_drafts(user_id=current_user.id, skip=skip, limit=limit)


@router.get(
    "/drafts/{draft_id}",
    response_model=DraftResponse,
    summary="Get Email Draft",
    description="Retrieve a single email draft owned by the authenticated user.",
)
def get_draft(
    draft_id: int = Path(..., ge=1, description="Unique ID of the draft."),
    current_user: User = Depends(get_current_user),
    service: DraftService = Depends(get_draft_service),
) -> DraftResponse:
    """Retrieve a draft by ID."""
    return service.get_draft(user_id=current_user.id, draft_id=draft_id)


@router.patch(
    "/drafts/{draft_id}",
    response_model=DraftResponse,
    summary="Update Email Draft",
    description="Partially update an existing email draft owned by the authenticated user.",
)
def update_draft(
    payload: DraftUpdate,
    draft_id: int = Path(..., ge=1, description="Unique ID of the draft."),
    current_user: User = Depends(get_current_user),
    service: DraftService = Depends(get_draft_service),
) -> DraftResponse:
    """Partially update an existing draft."""
    return service.update_draft(
        user_id=current_user.id, draft_id=draft_id, payload=payload
    )


@router.delete(
    "/drafts/{draft_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Email Draft",
    description="Delete an email draft owned by the authenticated user.",
)
def delete_draft(
    draft_id: int = Path(..., ge=1, description="Unique ID of the draft."),
    current_user: User = Depends(get_current_user),
    service: DraftService = Depends(get_draft_service),
) -> None:
    """Delete a draft by ID."""
    service.delete_draft(user_id=current_user.id, draft_id=draft_id)


@router.get(
    "/history",
    response_model=HistoryListResponse,
    summary="List Email Operation History",
    description="Retrieve paginated AI email operation history for the authenticated user.",
)
def list_history(
    history_id: Optional[int] = Query(
        default=None, ge=1, description="Optional history ID filter."
    ),
    draft_id: Optional[int] = Query(
        default=None, ge=1, description="Optional draft ID filter."
    ),
    skip: int = Query(default=0, ge=0, description="Number of records to skip."),
    limit: int = Query(
        default=20, ge=1, le=100, description="Maximum records to return."
    ),
    current_user: User = Depends(get_current_user),
    service: DraftService = Depends(get_draft_service),
) -> HistoryListResponse:
    """List email operation history with pagination."""
    return service.list_history(
        user_id=current_user.id,
        history_id=history_id,
        draft_id=draft_id,
        skip=skip,
        limit=limit,
    )


@router.delete(
    "/history/{history_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Email History Entry",
    description="Delete a single AI operation history entry owned by the authenticated user.",
)
def delete_history_entry(
    history_id: int = Path(..., ge=1, description="Unique ID of the history entry."),
    current_user: User = Depends(get_current_user),
    service: DraftService = Depends(get_draft_service),
) -> None:
    """Delete a single history entry by ID."""
    service.delete_history(user_id=current_user.id, history_id=history_id)
