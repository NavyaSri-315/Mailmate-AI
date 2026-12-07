"""Pydantic schemas for Priority 1 AI email operations."""

from typing import List, Optional, Tuple

from pydantic import BaseModel, Field, field_validator

from app.ai.languages import DEFAULT_LANGUAGE, validate_language

DEFAULT_GENERATION_LENGTH = "Medium"
SUPPORTED_GENERATION_LENGTHS: Tuple[str, ...] = ("Small", "Medium", "Large")

DEFAULT_SUMMARY_DETAIL = "Brief"
SUPPORTED_SUMMARY_DETAILS: Tuple[str, ...] = ("Brief", "Detailed")


def _validate_choice(value: str, allowed: Tuple[str, ...], label: str) -> str:
    cleaned = value.strip().lower()
    for item in allowed:
        if item.lower() == cleaned:
            return item
    raise ValueError(
        f"Unsupported {label} '{value}'. Supported values: {', '.join(allowed)}."
    )


def _validate_non_blank(value: str, field_name: str) -> str:
    stripped = value.strip()
    if not stripped:
        raise ValueError(f"{field_name} cannot be empty or whitespace only.")
    return stripped


class GenerateEmailRequest(BaseModel):
    """Request payload for POST /api/v1/generate."""

    prompt: str = Field(..., min_length=1, max_length=10_000)
    tone: str = Field(default="professional", min_length=1, max_length=50)
    language: str = Field(default=DEFAULT_LANGUAGE, min_length=1, max_length=50)
    length: str = Field(default=DEFAULT_GENERATION_LENGTH, min_length=1, max_length=20)
    context: Optional[str] = Field(default=None, max_length=200)
    recipient: Optional[str] = Field(default=None, max_length=255)
    draft_id: Optional[int] = Field(default=None, ge=1)

    @field_validator("prompt")
    @classmethod
    def prompt_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "prompt")

    @field_validator("language")
    @classmethod
    def language_must_be_supported(cls, value: str) -> str:
        return validate_language(value)

    @field_validator("length")
    @classmethod
    def length_must_be_supported(cls, value: str) -> str:
        return _validate_choice(value, SUPPORTED_GENERATION_LENGTHS, "length")


class GeneratedEmailOption(BaseModel):
    """A single generated email alternative."""

    subject: str
    body: str


class GenerateEmailResponse(BaseModel):
    """Response payload for POST /api/v1/generate returning two alternatives."""

    alternatives: List[GeneratedEmailOption] = Field(..., min_length=2, max_length=2)
    model_used: str
    history_id: int
    draft_id: Optional[int] = None


class TemplateGenerateEmailRequest(BaseModel):
    """Request payload for POST /api/v1/generate/template returning a single email."""

    template_name: str = Field(..., min_length=1, max_length=120)
    template_purpose: str = Field(..., min_length=1, max_length=500)
    template_subject: str = Field(..., min_length=1, max_length=500)
    template_body: str = Field(..., min_length=1, max_length=10_000)
    user_context: str = Field(..., min_length=1, max_length=5_000)
    tone: str = Field(default="professional", min_length=1, max_length=50)
    language: str = Field(default=DEFAULT_LANGUAGE, min_length=1, max_length=50)
    length: str = Field(default=DEFAULT_GENERATION_LENGTH, min_length=1, max_length=20)
    draft_id: Optional[int] = Field(default=None, ge=1)

    @field_validator("template_name")
    @classmethod
    def template_name_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "template_name")

    @field_validator("template_purpose")
    @classmethod
    def template_purpose_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "template_purpose")

    @field_validator("template_subject")
    @classmethod
    def template_subject_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "template_subject")

    @field_validator("template_body")
    @classmethod
    def template_body_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "template_body")

    @field_validator("user_context")
    @classmethod
    def user_context_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "user_context")

    @field_validator("language")
    @classmethod
    def language_must_be_supported(cls, value: str) -> str:
        return validate_language(value)

    @field_validator("length")
    @classmethod
    def length_must_be_supported(cls, value: str) -> str:
        return _validate_choice(value, SUPPORTED_GENERATION_LENGTHS, "length")


class TemplateGenerateEmailResponse(BaseModel):
    """Response payload for POST /api/v1/generate/template."""

    subject: str
    body: str
    template_name: str
    model_used: str
    history_id: int
    draft_id: Optional[int] = None


class SelectGeneratedEmailRequest(BaseModel):
    """Request payload for POST /api/v1/generate/select."""

    history_id: int = Field(..., ge=1)
    subject: str = Field(..., min_length=1, max_length=500)
    body: str = Field(..., min_length=1, max_length=50_000)

    @field_validator("subject")
    @classmethod
    def subject_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "subject")

    @field_validator("body")
    @classmethod
    def body_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "body")


class SelectGeneratedEmailResponse(BaseModel):
    """Response payload for POST /api/v1/generate/select."""

    subject: str
    body: str
    history_id: int


class RegenerateEmailRequest(BaseModel):
    """Request payload for POST /api/v1/generate/regenerate."""

    history_id: Optional[int] = Field(default=None, ge=1)
    original_prompt: str = Field(..., min_length=1, max_length=10_000)
    selected_subject: str = Field(..., min_length=1, max_length=500)
    selected_body: str = Field(..., min_length=1, max_length=50_000)
    modification_instructions: str = Field(..., min_length=1, max_length=2_000)
    tone: str = Field(default="professional", min_length=1, max_length=50)
    language: str = Field(default=DEFAULT_LANGUAGE, min_length=1, max_length=50)
    length: str = Field(default=DEFAULT_GENERATION_LENGTH, min_length=1, max_length=20)
    context: Optional[str] = Field(default=None, max_length=200)
    recipient: Optional[str] = Field(default=None, max_length=255)
    draft_id: Optional[int] = Field(default=None, ge=1)

    @field_validator("original_prompt")
    @classmethod
    def original_prompt_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "original_prompt")

    @field_validator("selected_subject")
    @classmethod
    def selected_subject_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "selected_subject")

    @field_validator("selected_body")
    @classmethod
    def selected_body_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "selected_body")

    @field_validator("modification_instructions")
    @classmethod
    def modification_instructions_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "modification_instructions")

    @field_validator("language")
    @classmethod
    def language_must_be_supported(cls, value: str) -> str:
        return validate_language(value)

    @field_validator("length")
    @classmethod
    def length_must_be_supported(cls, value: str) -> str:
        return _validate_choice(value, SUPPORTED_GENERATION_LENGTHS, "length")


class RegenerateEmailResponse(BaseModel):
    """Response payload for POST /api/v1/generate/regenerate."""

    subject: str
    body: str
    model_used: str
    history_id: int
    draft_id: Optional[int] = None


class SummarizeEmailRequest(BaseModel):
    """Request payload for POST /api/v1/summarize."""

    email_text: str = Field(..., min_length=1, max_length=20_000)
    language: str = Field(default=DEFAULT_LANGUAGE, min_length=1, max_length=50)
    detail: str = Field(default=DEFAULT_SUMMARY_DETAIL, min_length=1, max_length=20)
    draft_id: Optional[int] = Field(default=None, ge=1)

    @field_validator("email_text")
    @classmethod
    def email_text_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "email_text")

    @field_validator("language")
    @classmethod
    def language_must_be_supported(cls, value: str) -> str:
        return validate_language(value)

    @field_validator("detail")
    @classmethod
    def detail_must_be_supported(cls, value: str) -> str:
        return _validate_choice(value, SUPPORTED_SUMMARY_DETAILS, "detail")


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


class EnhancePromptRequest(BaseModel):
    """Request payload for POST /api/v1/enhance-prompt."""

    prompt: str = Field(..., min_length=1, max_length=10_000)
    tone: str = Field(default="professional", min_length=1, max_length=50)
    language: str = Field(default=DEFAULT_LANGUAGE, min_length=1, max_length=50)
    length: str = Field(default=DEFAULT_GENERATION_LENGTH, min_length=1, max_length=20)

    @field_validator("prompt")
    @classmethod
    def prompt_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "prompt")

    @field_validator("tone")
    @classmethod
    def tone_not_blank(cls, value: str) -> str:
        return _validate_non_blank(value, "tone")

    @field_validator("language")
    @classmethod
    def language_must_be_supported(cls, value: str) -> str:
        return validate_language(value)

    @field_validator("length")
    @classmethod
    def length_must_be_supported(cls, value: str) -> str:
        return _validate_choice(value, SUPPORTED_GENERATION_LENGTHS, "length")


class EnhancePromptResponse(BaseModel):
    """Response payload for POST /api/v1/enhance-prompt."""

    original_prompt: str
    enhanced_prompt: str
