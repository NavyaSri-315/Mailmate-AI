"""REST API routes for user-scoped Priority 1 AI email operations."""

from fastapi import APIRouter, Depends

from app.api.deps import get_current_user, get_email_ai_service
from app.db.models.user import User
from app.schemas.email_ai import (
    EnhancePromptRequest,
    EnhancePromptResponse,
    GenerateEmailRequest,
    GenerateEmailResponse,
    ImproveEmailRequest,
    ImproveEmailResponse,
    RegenerateEmailRequest,
    RegenerateEmailResponse,
    SelectGeneratedEmailRequest,
    SelectGeneratedEmailResponse,
    SummarizeEmailRequest,
    SummarizeEmailResponse,
    TemplateGenerateEmailRequest,
    TemplateGenerateEmailResponse,
)
from app.services.email_ai_service import EmailAIService

router = APIRouter(tags=["AI Email Operations"])


@router.post(
    "/enhance-prompt",
    response_model=EnhancePromptResponse,
    summary="Enhance Email Prompt",
    description="Transform a rough email prompt into a clearer, structured instruction without creating history or drafts.",
)
def enhance_prompt(
    payload: EnhancePromptRequest,
    current_user: User = Depends(get_current_user),
    service: EmailAIService = Depends(get_email_ai_service),
) -> EnhancePromptResponse:
    """Enhance a user's rough email prompt using Groq AI."""
    return service.enhance_prompt(user_id=current_user.id, payload=payload)


@router.post(
    "/generate",
    response_model=GenerateEmailResponse,
    summary="Generate Email Alternatives",
    description="Generate two distinct email alternatives from a prompt, tone, language, and length.",
)
def generate_email(
    payload: GenerateEmailRequest,
    current_user: User = Depends(get_current_user),
    service: EmailAIService = Depends(get_email_ai_service),
) -> GenerateEmailResponse:
    """Generate two distinct email alternatives using Groq AI."""
    return service.generate_email(user_id=current_user.id, payload=payload)


@router.post(
    "/generate/template",
    response_model=TemplateGenerateEmailResponse,
    summary="Generate Email From Template",
    description="Generate a single personalized email from a template and user context.",
)
def generate_email_from_template(
    payload: TemplateGenerateEmailRequest,
    current_user: User = Depends(get_current_user),
    service: EmailAIService = Depends(get_email_ai_service),
) -> TemplateGenerateEmailResponse:
    """Generate a single personalized email from a template using Groq AI."""
    return service.generate_from_template(user_id=current_user.id, payload=payload)


@router.post(
    "/generate/select",
    response_model=SelectGeneratedEmailResponse,
    summary="Select Generated Email",
    description="Persist the user's selected email alternative on the existing history record.",
)
def select_generated_email(
    payload: SelectGeneratedEmailRequest,
    current_user: User = Depends(get_current_user),
    service: EmailAIService = Depends(get_email_ai_service),
) -> SelectGeneratedEmailResponse:
    """Persist the user-selected email alternative."""
    return service.select_generated_email(user_id=current_user.id, payload=payload)


@router.post(
    "/generate/regenerate",
    response_model=RegenerateEmailResponse,
    summary="Regenerate Selected Email",
    description="Revise the selected email alternative using modification instructions.",
)
def regenerate_email(
    payload: RegenerateEmailRequest,
    current_user: User = Depends(get_current_user),
    service: EmailAIService = Depends(get_email_ai_service),
) -> RegenerateEmailResponse:
    """Regenerate the selected email alternative using Groq AI."""
    return service.regenerate_email(user_id=current_user.id, payload=payload)


@router.post(
    "/summarize",
    response_model=SummarizeEmailResponse,
    summary="Summarize Email",
    description="Summarize an email into an overview, key points, and action items.",
)
def summarize_email(
    payload: SummarizeEmailRequest,
    current_user: User = Depends(get_current_user),
    service: EmailAIService = Depends(get_email_ai_service),
) -> SummarizeEmailResponse:
    """Summarize an email using Groq AI."""
    return service.summarize_email(user_id=current_user.id, payload=payload)


@router.post(
    "/improve",
    response_model=ImproveEmailResponse,
    summary="Improve Grammar & Clarity",
    description="Correct grammar and improve clarity while preserving original intent.",
)
def improve_email(
    payload: ImproveEmailRequest,
    current_user: User = Depends(get_current_user),
    service: EmailAIService = Depends(get_email_ai_service),
) -> ImproveEmailResponse:
    """Improve grammar and clarity using Groq AI."""
    return service.improve_email(user_id=current_user.id, payload=payload)
