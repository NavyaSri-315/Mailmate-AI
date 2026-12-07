"""Service layer orchestrating user-scoped Priority 1 AI email operations."""

import json
from typing import Any, Dict, List, Optional, Tuple

from app.ai.client import GroqClient
from app.ai.guardrails import detect_prompt_injection, sanitize_user_input
from app.ai.parser import parse_json_response
from app.ai.prompts import (
    PromptPair,
    build_generate_prompt,
    build_improve_prompt,
    build_rewrite_prompt,
    build_summarize_prompt,
)
from app.core.exceptions import ExternalServiceError, NotFoundError
from app.core.logging import get_logger
from app.repositories.draft_repository import DraftRepository
from app.repositories.history_repository import HistoryRepository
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

logger = get_logger(__name__)


def _require_str(data: Dict[str, Any], key: str, *, allow_empty: bool = False) -> str:
    value = data.get(key)
    if not isinstance(value, str):
        raise ExternalServiceError("AI returned an unexpected response structure.")
    stripped = value.strip()
    if not allow_empty and not stripped:
        raise ExternalServiceError("AI returned an incomplete response.")
    return stripped


def _require_str_list(data: Dict[str, Any], key: str) -> List[str]:
    value = data.get(key)
    if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
        raise ExternalServiceError("AI returned an unexpected response structure.")
    return [item.strip() for item in value if item.strip()]


class EmailAIService:
    """Coordinates guardrails, prompts, Groq inference, parsing, and user-scoped history."""

    def __init__(
        self,
        groq_client: GroqClient,
        history_repo: HistoryRepository,
        draft_repo: DraftRepository,
    ) -> None:
        self.groq_client = groq_client
        self.history_repo = history_repo
        self.draft_repo = draft_repo

    def _validate_draft_exists(self, draft_id: Optional[int], user_id: int) -> None:
        if (
            draft_id is not None
            and self.draft_repo.get_by_id_for_user(draft_id, user_id) is None
        ):
            raise NotFoundError(f"Draft with id {draft_id} not found.")

    def _run_json_operation(
        self,
        *,
        operation: str,
        prompt_pair: PromptPair,
        user_id: int,
        draft_id: Optional[int],
    ) -> Tuple[Dict[str, Any], str, str]:
        """Execute Groq completion and parse JSON without persisting on failure."""
        completion = self.groq_client.chat_completion(
            system_prompt=prompt_pair.system_prompt,
            user_prompt=prompt_pair.user_prompt,
            json_mode=True,
        )
        parsed = parse_json_response(completion.content)
        logger.info(
            "AI operation '%s' completed (model=%s, user_id=%s, draft_id=%s)",
            operation,
            completion.model,
            user_id,
            draft_id,
        )
        return parsed, completion.content, completion.model

    def generate_email(
        self, *, user_id: int, payload: GenerateEmailRequest
    ) -> GenerateEmailResponse:
        """Generate a new email from a user prompt and record user-scoped history."""
        self._validate_draft_exists(payload.draft_id, user_id)
        clean_prompt = sanitize_user_input(payload.prompt, max_length=10_000)
        detect_prompt_injection(clean_prompt)

        clean_context = (
            sanitize_user_input(payload.context, max_length=200)
            if payload.context
            else None
        )
        clean_recipient = (
            sanitize_user_input(payload.recipient, max_length=255)
            if payload.recipient
            else None
        )

        prompt_pair = build_generate_prompt(
            prompt=clean_prompt,
            tone=payload.tone,
            context=clean_context,
            recipient=clean_recipient,
        )
        parsed, raw_output, model_used = self._run_json_operation(
            operation="generate",
            prompt_pair=prompt_pair,
            user_id=user_id,
            draft_id=payload.draft_id,
        )

        subject = _require_str(parsed, "subject")
        body = _require_str(parsed, "body")

        history = self.history_repo.create(
            user_id=user_id,
            draft_id=payload.draft_id,
            operation="generate",
            input_text=clean_prompt,
            output_text=raw_output,
            model_used=model_used,
            metadata_json=json.dumps({"tone": payload.tone, "context": clean_context}),
        )
        return GenerateEmailResponse(
            subject=subject,
            body=body,
            model_used=model_used,
            history_id=history.id,
            draft_id=payload.draft_id,
        )

    def rewrite_email(
        self, *, user_id: int, payload: RewriteEmailRequest
    ) -> RewriteEmailResponse:
        """Rewrite an existing email in the target tone and record user-scoped history."""
        self._validate_draft_exists(payload.draft_id, user_id)
        clean_email = sanitize_user_input(payload.email_text, max_length=15_000)
        detect_prompt_injection(clean_email)

        clean_instructions = (
            sanitize_user_input(payload.instructions, max_length=2_000)
            if payload.instructions
            else None
        )
        if clean_instructions:
            detect_prompt_injection(clean_instructions)

        prompt_pair = build_rewrite_prompt(
            email_text=clean_email,
            tone=payload.tone,
            instructions=clean_instructions,
        )
        parsed, raw_output, model_used = self._run_json_operation(
            operation="rewrite",
            prompt_pair=prompt_pair,
            user_id=user_id,
            draft_id=payload.draft_id,
        )

        raw_subject = parsed.get("subject")
        subject = (
            raw_subject.strip()
            if isinstance(raw_subject, str) and raw_subject.strip()
            else None
        )
        body = _require_str(parsed, "body")

        history = self.history_repo.create(
            user_id=user_id,
            draft_id=payload.draft_id,
            operation="rewrite",
            input_text=clean_email,
            output_text=raw_output,
            model_used=model_used,
            metadata_json=json.dumps({"tone": payload.tone}),
        )
        return RewriteEmailResponse(
            subject=subject,
            body=body,
            model_used=model_used,
            history_id=history.id,
            draft_id=payload.draft_id,
        )

    def summarize_email(
        self, *, user_id: int, payload: SummarizeEmailRequest
    ) -> SummarizeEmailResponse:
        """Summarize an email and record user-scoped history."""
        self._validate_draft_exists(payload.draft_id, user_id)
        clean_email = sanitize_user_input(payload.email_text, max_length=20_000)
        detect_prompt_injection(clean_email)

        prompt_pair = build_summarize_prompt(email_text=clean_email)
        parsed, raw_output, model_used = self._run_json_operation(
            operation="summarize",
            prompt_pair=prompt_pair,
            user_id=user_id,
            draft_id=payload.draft_id,
        )

        summary = _require_str(parsed, "summary")
        key_points = _require_str_list(parsed, "key_points")
        action_items = _require_str_list(parsed, "action_items")

        history = self.history_repo.create(
            user_id=user_id,
            draft_id=payload.draft_id,
            operation="summarize",
            input_text=clean_email,
            output_text=raw_output,
            model_used=model_used,
        )
        return SummarizeEmailResponse(
            summary=summary,
            key_points=key_points,
            action_items=action_items,
            model_used=model_used,
            history_id=history.id,
            draft_id=payload.draft_id,
        )

    def improve_email(
        self, *, user_id: int, payload: ImproveEmailRequest
    ) -> ImproveEmailResponse:
        """Correct grammar and improve clarity, recording user-scoped history."""
        self._validate_draft_exists(payload.draft_id, user_id)
        clean_email = sanitize_user_input(payload.email_text, max_length=15_000)
        detect_prompt_injection(clean_email)

        prompt_pair = build_improve_prompt(email_text=clean_email)
        parsed, raw_output, model_used = self._run_json_operation(
            operation="improve",
            prompt_pair=prompt_pair,
            user_id=user_id,
            draft_id=payload.draft_id,
        )

        improved_text = _require_str(parsed, "improved_text")
        changes_summary = _require_str_list(parsed, "changes_summary")

        history = self.history_repo.create(
            user_id=user_id,
            draft_id=payload.draft_id,
            operation="improve",
            input_text=clean_email,
            output_text=raw_output,
            model_used=model_used,
        )
        return ImproveEmailResponse(
            improved_text=improved_text,
            changes_summary=changes_summary,
            model_used=model_used,
            history_id=history.id,
            draft_id=payload.draft_id,
        )
