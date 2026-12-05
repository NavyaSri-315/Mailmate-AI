"""Pydantic schemas for email drafts and operation history."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class DraftCreate(BaseModel):
    """Request schema for creating a new email draft."""

    title: Optional[str] = Field(default=None, max_length=255)
    subject: Optional[str] = Field(default=None, max_length=500)
    body: str = Field(..., min_length=1, max_length=50_000)
    recipient: Optional[str] = Field(default=None, max_length=255)
    tone: Optional[str] = Field(default=None, max_length=50)
    category: Optional[str] = Field(default=None, max_length=50)
    status: str = Field(default="draft", max_length=30)

    @field_validator("body")
    @classmethod
    def body_must_not_be_blank(cls, value: str) -> str:
        """Ensure body contains non-whitespace characters."""
        stripped = value.strip()
        if not stripped:
            raise ValueError("Email body cannot be empty or whitespace only.")
        return stripped


class DraftUpdate(BaseModel):
    """Request schema for partially updating an existing email draft."""

    title: Optional[str] = Field(default=None, max_length=255)
    subject: Optional[str] = Field(default=None, max_length=500)
    body: Optional[str] = Field(default=None, min_length=1, max_length=50_000)
    recipient: Optional[str] = Field(default=None, max_length=255)
    tone: Optional[str] = Field(default=None, max_length=50)
    category: Optional[str] = Field(default=None, max_length=50)
    status: Optional[str] = Field(default=None, max_length=30)

    @field_validator("body")
    @classmethod
    def body_must_not_be_blank(cls, value: Optional[str]) -> Optional[str]:
        """Ensure provided body is not whitespace-only."""
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("Email body cannot be empty or whitespace only.")
        return stripped

    @model_validator(mode="after")
    def non_nullable_fields_cannot_be_null(self) -> "DraftUpdate":
        """Reject explicit JSON null for database non-nullable columns."""
        if "body" in self.model_fields_set and self.body is None:
            raise ValueError("body cannot be null.")
        if "status" in self.model_fields_set and self.status is None:
            raise ValueError("status cannot be null.")
        return self


class DraftResponse(BaseModel):
    """Response schema representing a persisted email draft."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: Optional[str]
    subject: Optional[str]
    body: str
    recipient: Optional[str]
    tone: Optional[str]
    category: Optional[str]
    status: str
    created_at: datetime
    updated_at: datetime


class DraftListResponse(BaseModel):
    """Paginated response for listing email drafts."""

    items: List[DraftResponse]
    skip: int
    limit: int
    count: int


class HistoryResponse(BaseModel):
    """Response schema representing an AI email operation history entry."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    draft_id: Optional[int]
    operation: str
    input_text: str
    output_text: str
    model_used: str
    metadata_json: Optional[str]
    created_at: datetime


class HistoryListResponse(BaseModel):
    """Paginated response for listing email operation history."""

    items: List[HistoryResponse]
    skip: int
    limit: int
    count: int
