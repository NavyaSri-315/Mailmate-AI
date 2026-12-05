"""Pydantic schemas for Priority 1 AI email operations."""

from typing import List, Optional

from pydantic import BaseModel, Field, field_validator


def _validate_non_blank(value: str, field_name: str) -> str:
    stripped = value.strip()
    if not stripped:
        raise ValueError(f"{field_name} cannot be empty or whitespace only.")
    return stripped


class GenerateEmailRequest(BaseModel):
    """Request payload for POST /api/v1/generate."""

    prompt: str = Field(..., min_length=1, max_length=10_000)
    tone: str = Field(default="professional", min_length=1, max_length=50)
    context: Optional[str] = Field(default=None, max_length=200)
    recipient: Optional[str] = Field(default=None, max_length=255)
    draft_id: Optional[int] = Field(default=None, ge=1)

    @field_validator("prompt")
    @classmethod
    def prompt_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "prompt")


class GenerateEmailResponse(BaseModel):
    """Response payload for POST /api/v1/generate."""

    subject: str
    body: str
    model_used: str
    history_id: int
    draft_id: Optional[int] = None


class RewriteEmailRequest(BaseModel):
    """Request payload for POST /api/v1/rewrite."""

    email_text: str = Field(..., min_length=1, max_length=15_000)
    tone: str = Field(default="professional", min_length=1, max_length=50)
    instructions: Optional[str] = Field(default=None, max_length=2_000)
    draft_id: Optional[int] = Field(default=None, ge=1)

    @field_validator("email_text")
    @classmethod
    def email_text_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "email_text")


class RewriteEmailResponse(BaseModel):
    """Response payload for POST /api/v1/rewrite."""

    subject: Optional[str] = None
    body: str
    model_used: str
    history_id: int
    draft_id: Optional[int] = None


class SummarizeEmailRequest(BaseModel):
    """Request payload for POST /api/v1/summarize."""

    email_text: str = Field(..., min_length=1, max_length=20_000)
    draft_id: Optional[int] = Field(default=None, ge=1)

    @field_validator("email_text")
    @classmethod
    def email_text_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "email_text")


class SummarizeEmailResponse(BaseModel):
    """Response payload for POST /api/v1/summarize."""

    summary: str
    key_points: List[str]
    action_items: List[str]
    model_used: str
    history_id: int
    draft_id: Optional[int] = None


class ImproveEmailRequest(BaseModel):
    """Request payload for POST /api/v1/improve."""

    email_text: str = Field(..., min_length=1, max_length=15_000)
    draft_id: Optional[int] = Field(default=None, ge=1)

    @field_validator("email_text")
    @classmethod
    def email_text_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "email_text")


class ImproveEmailResponse(BaseModel):
    """Response payload for POST /api/v1/improve."""

    improved_text: str
    changes_summary: List[str]
    model_used: str
    history_id: int
    draft_id: Optional[int] = None
