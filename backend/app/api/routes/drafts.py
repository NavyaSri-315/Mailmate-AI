"""REST API routes for managing email drafts and reading operation history."""

from typing import Optional

from fastapi import APIRouter, Depends, Path, Query, status

from app.api.deps import get_draft_service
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
    description="Create and persist a new email draft.",
)
def create_draft(
    payload: DraftCreate,
    service: DraftService = Depends(get_draft_service),
) -> DraftResponse:
    """Create a new email draft."""
    return service.create_draft(payload)


@router.get(
    "/drafts",
    response_model=DraftListResponse,
    summary="List Email Drafts",
    description="Retrieve a paginated list of saved email drafts.",
)
def list_drafts(
    skip: int = Query(default=0, ge=0, description="Number of records to skip."),
    limit: int = Query(
        default=20, ge=1, le=100, description="Maximum records to return."
    ),
    service: DraftService = Depends(get_draft_service),
) -> DraftListResponse:
    """List saved email drafts with pagination."""
    return service.list_drafts(skip=skip, limit=limit)


@router.get(
    "/drafts/{draft_id}",
    response_model=DraftResponse,
    summary="Get Email Draft",
    description="Retrieve a single email draft by ID.",
)
def get_draft(
    draft_id: int = Path(..., ge=1, description="Unique ID of the draft."),
    service: DraftService = Depends(get_draft_service),
) -> DraftResponse:
    """Retrieve a draft by ID."""
    return service.get_draft(draft_id)


@router.patch(
    "/drafts/{draft_id}",
    response_model=DraftResponse,
    summary="Update Email Draft",
    description="Partially update an existing email draft.",
)
def update_draft(
    payload: DraftUpdate,
    draft_id: int = Path(..., ge=1, description="Unique ID of the draft."),
    service: DraftService = Depends(get_draft_service),
) -> DraftResponse:
    """Partially update an existing draft."""
    return service.update_draft(draft_id, payload)


@router.delete(
    "/drafts/{draft_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Email Draft",
    description="Delete an email draft by ID.",
)
def delete_draft(
    draft_id: int = Path(..., ge=1, description="Unique ID of the draft."),
    service: DraftService = Depends(get_draft_service),
) -> None:
    """Delete a draft by ID."""
    service.delete_draft(draft_id)


@router.get(
    "/history",
    response_model=HistoryListResponse,
    summary="List Email Operation History",
    description="Retrieve paginated AI email operation history, optionally filtered by draft ID.",
)
def list_history(
    draft_id: Optional[int] = Query(
        default=None, ge=1, description="Optional draft ID filter."
    ),
    skip: int = Query(default=0, ge=0, description="Number of records to skip."),
    limit: int = Query(
        default=20, ge=1, le=100, description="Maximum records to return."
    ),
    service: DraftService = Depends(get_draft_service),
) -> HistoryListResponse:
    """List email operation history with pagination."""
    return service.list_history(draft_id=draft_id, skip=skip, limit=limit)
