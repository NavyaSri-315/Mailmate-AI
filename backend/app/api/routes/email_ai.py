"""REST API routes for Priority 1 AI email operations."""

from fastapi import APIRouter, Depends

from app.api.deps import get_email_ai_service
from app.schemas.email_ai import (
    GenerateEmailRequest,
    GenerateEmailResponse,
    ImproveEmailRequest,
    ImproveEmailResponse,
    RewriteEmailRequest,
    RewriteEmailResponse,
    SummarizeEmailRequest,
    SummarizeEmailResponse,
)
from app.services.email_ai_service import EmailAIService

router = APIRouter(tags=["AI Email Operations"])


@router.post(
    "/generate",
    response_model=GenerateEmailResponse,
    summary="Generate Email",
    description="Generate a new email from a prompt, tone, and optional context.",
)
def generate_email(
    payload: GenerateEmailRequest,
    service: EmailAIService = Depends(get_email_ai_service),
) -> GenerateEmailResponse:
    """Generate a new email using Groq AI."""
    return service.generate_email(payload)


@router.post(
    "/rewrite",
    response_model=RewriteEmailResponse,
    summary="Rewrite Email",
    description="Rewrite an existing email in a target tone or with custom instructions.",
)
def rewrite_email(
    payload: RewriteEmailRequest,
    service: EmailAIService = Depends(get_email_ai_service),
) -> RewriteEmailResponse:
    """Rewrite an existing email using Groq AI."""
    return service.rewrite_email(payload)


@router.post(
    "/summarize",
    response_model=SummarizeEmailResponse,
    summary="Summarize Email",
    description="Summarize an email into an overview, key points, and action items.",
)
def summarize_email(
    payload: SummarizeEmailRequest,
    service: EmailAIService = Depends(get_email_ai_service),
) -> SummarizeEmailResponse:
    """Summarize an email using Groq AI."""
    return service.summarize_email(payload)


@router.post(
    "/improve",
    response_model=ImproveEmailResponse,
    summary="Improve Grammar & Clarity",
    description="Correct grammar and improve clarity while preserving original intent.",
)
def improve_email(
    payload: ImproveEmailRequest,
    service: EmailAIService = Depends(get_email_ai_service),
) -> ImproveEmailResponse:
    """Improve grammar and clarity using Groq AI."""
    return service.improve_email(payload)
