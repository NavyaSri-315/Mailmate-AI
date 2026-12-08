"""Service layer orchestrating user-scoped Priority 1 AI email operations."""

import json
from typing import Any, Dict, List, Optional, Tuple

from app.ai.client import GroqClient
from app.ai.guardrails import detect_prompt_injection, sanitize_user_input
from app.ai.languages import detect_email_language
from app.ai.parser import parse_json_response
from app.ai.prompts import (
    PromptPair,
    build_enhance_prompt,
    build_generate_prompt,
    build_improve_prompt,
    build_regenerate_prompt,
    build_summarize_prompt,
    build_template_generate_prompt,
)
from app.core.exceptions import ExternalServiceError, NotFoundError
from app.core.logging import get_logger
from app.repositories.draft_repository import DraftRepository
from app.repositories.history_repository import HistoryRepository
from app.schemas.email_ai import (
    EnhancePromptRequest,
    EnhancePromptResponse,
    GenerateEmailRequest,
    GenerateEmailResponse,
    GeneratedEmailOption,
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


def _extract_two_alternatives(
    parsed: Dict[str, Any],
) -> Optional[List[GeneratedEmailOption]]:
    """Extract two valid, distinct GeneratedEmailOption items from parsed AI JSON."""
    raw_list: Optional[List[Any]] = None
    for key in ("alternatives", "options", "emails"):
        candidate = parsed.get(key)
        if isinstance(candidate, list):
            raw_list = candidate
            break

    if raw_list is None:
        pair_keys = [
            ("alternative_1", "alternative_2"),
            ("email_1", "email_2"),
            ("option_1", "option_2"),
        ]
        for first_key, second_key in pair_keys:
            if isinstance(parsed.get(first_key), dict) and isinstance(
                parsed.get(second_key), dict
            ):
                raw_list = [parsed[first_key], parsed[second_key]]
                break

    if not raw_list or len(raw_list) != 2:
        return None

    valid: List[GeneratedEmailOption] = []
    for item in raw_list:
        if not isinstance(item, dict):
            return None
        subject = item.get("subject") or item.get("title")
        body = item.get("body") or item.get("content") or item.get("text")
        if (
            not isinstance(subject, str)
            or not subject.strip()
            or not isinstance(body, str)
            or not body.strip()
        ):
            return None
        valid.append(
            GeneratedEmailOption(
                subject=subject.strip(),
                body=body.strip(),
            )
        )

    if (
        valid[0].subject == valid[1].subject
        and valid[0].body == valid[1].body
    ):
        return None

    return valid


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

    def enhance_prompt(
        self, *, user_id: int, payload: EnhancePromptRequest
    ) -> EnhancePromptResponse:
        """Enhance a rough user prompt without creating history or draft records."""
        clean_prompt = sanitize_user_input(payload.prompt, max_length=10_000)
        detect_prompt_injection(clean_prompt)

        prompt_pair = build_enhance_prompt(
            prompt=clean_prompt,
            tone=payload.tone,
            language=payload.language,
            length=payload.length,
        )
        parsed, _, _ = self._run_json_operation(
            operation="enhance_prompt",
            prompt_pair=prompt_pair,
            user_id=user_id,
            draft_id=None,
        )
        enhanced = _require_str(parsed, "enhanced_prompt")
        return EnhancePromptResponse(
            original_prompt=clean_prompt,
            enhanced_prompt=enhanced,
        )

    def generate_email(
        self, *, user_id: int, payload: GenerateEmailRequest
    ) -> GenerateEmailResponse:
        """Generate two distinct email alternatives and create one history entry."""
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
            language=payload.language,
            length=payload.length,
            context=clean_context,
            recipient=clean_recipient,
        )
        alternatives: Optional[List[GeneratedEmailOption]] = None
        raw_output = ""
        model_used = ""
        last_error: Optional[ExternalServiceError] = None

        for attempt in range(2):
            completion = self.groq_client.chat_completion(
                system_prompt=prompt_pair.system_prompt,
                user_prompt=prompt_pair.user_prompt,
                json_mode=True,
            )
            raw_output = completion.content
            model_used = completion.model

            try:
                parsed = parse_json_response(raw_output)
            except ExternalServiceError as exc:
                last_error = exc
                logger.warning(
                    "AI generate attempt %s returned unparseable JSON (user_id=%s): %s",
                    attempt + 1,
                    user_id,
                    exc.message,
                )
                continue

            alternatives = _extract_two_alternatives(parsed)
            if alternatives is not None:
                logger.info(
                    "AI operation 'generate' completed (model=%s, user_id=%s, draft_id=%s, attempt=%s)",
                    model_used,
                    user_id,
                    payload.draft_id,
                    attempt + 1,
                )
                break

            raw_alt = parsed.get("alternatives")
            logger.warning(
                "AI generate attempt %s returned invalid alternatives structure (keys=%s, count=%s)",
                attempt + 1,
                list(parsed.keys()),
                len(raw_alt) if isinstance(raw_alt, list) else None,
            )
            last_error = ExternalServiceError(
                "AI did not return two valid email alternatives."
            )

        if alternatives is None:
            raise last_error or ExternalServiceError(
                "AI did not return two valid email alternatives."
            )

        normalized_output = json.dumps(
            {"alternatives": [alt.model_dump() for alt in alternatives]}
        )

        history = self.history_repo.create(
            user_id=user_id,
            draft_id=payload.draft_id,
            operation="generate",
            input_text=clean_prompt,
            output_text=normalized_output or raw_output,
            model_used=model_used,
            metadata_json=json.dumps(
                {
                    "tone": payload.tone,
                    "language": payload.language,
                    "length": payload.length,
                    "context": clean_context,
                }
            ),
        )
        return GenerateEmailResponse(
            alternatives=alternatives,
            model_used=model_used,
            history_id=history.id,
            draft_id=payload.draft_id,
        )

    def generate_from_template(
        self, *, user_id: int, payload: TemplateGenerateEmailRequest
    ) -> TemplateGenerateEmailResponse:
        """Generate a single personalized email from a template and persist one history entry."""
        self._validate_draft_exists(payload.draft_id, user_id)
        clean_name = sanitize_user_input(payload.template_name, max_length=120)
        clean_purpose = sanitize_user_input(payload.template_purpose, max_length=500)
        clean_subject = sanitize_user_input(payload.template_subject, max_length=500)
        clean_body = sanitize_user_input(payload.template_body, max_length=10_000)
        clean_context = sanitize_user_input(payload.user_context, max_length=5_000)
        detect_prompt_injection(clean_context)

        prompt_pair = build_template_generate_prompt(
            template_name=clean_name,
            template_purpose=clean_purpose,
            template_subject=clean_subject,
            template_body=clean_body,
            user_context=clean_context,
            tone=payload.tone,
            language=payload.language,
            length=payload.length,
        )
        parsed, _, model_used = self._run_json_operation(
            operation="generate_template",
            prompt_pair=prompt_pair,
            user_id=user_id,
            draft_id=payload.draft_id,
        )

        subject = _require_str(parsed, "subject")
        body = _require_str(parsed, "body")
        final_output = json.dumps({"subject": subject, "body": body})

        history = self.history_repo.create(
            user_id=user_id,
            draft_id=payload.draft_id,
            operation="generate",
            input_text=f"Template: {clean_name}\n\nContext:\n{clean_context}",
            output_text=final_output,
            model_used=model_used,
            metadata_json=json.dumps(
                {
                    "tone": payload.tone,
                    "language": payload.language,
                    "length": payload.length,
                    "template_name": clean_name,
                }
            ),
        )
        return TemplateGenerateEmailResponse(
            subject=subject,
            body=body,
            template_name=clean_name,
            model_used=model_used,
            history_id=history.id,
            draft_id=payload.draft_id,
        )

    def select_generated_email(
        self, *, user_id: int, payload: SelectGeneratedEmailRequest
    ) -> SelectGeneratedEmailResponse:
        """Persist the user-selected alternative on the existing Generate history entry."""
        entry = self.history_repo.get_by_id_for_user(payload.history_id, user_id)
        if entry is None:
            raise NotFoundError(f"History entry with id {payload.history_id} not found.")

        final_json = json.dumps(
            {"subject": payload.subject, "body": payload.body}
        )
        self.history_repo.update_output(entry, output_text=final_json)
        return SelectGeneratedEmailResponse(
            subject=payload.subject,
            body=payload.body,
            history_id=entry.id,
        )

    def regenerate_email(
        self, *, user_id: int, payload: RegenerateEmailRequest
    ) -> RegenerateEmailResponse:
        """Regenerate the selected email alternative using modification instructions."""
        self._validate_draft_exists(payload.draft_id, user_id)

        existing_entry = None
        if payload.history_id is not None:
            existing_entry = self.history_repo.get_by_id_for_user(
                payload.history_id, user_id
            )
            if existing_entry is None:
                raise NotFoundError(
                    f"History entry with id {payload.history_id} not found."
                )

        clean_prompt = sanitize_user_input(payload.original_prompt, max_length=10_000)
        clean_subject = sanitize_user_input(payload.selected_subject, max_length=500)
        clean_body = sanitize_user_input(payload.selected_body, max_length=50_000)
        clean_instructions = sanitize_user_input(
            payload.modification_instructions, max_length=2_000
        )
        detect_prompt_injection(clean_prompt)
        detect_prompt_injection(clean_instructions)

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

        prompt_pair = build_regenerate_prompt(
            original_prompt=clean_prompt,
            selected_subject=clean_subject,
            selected_body=clean_body,
            modification_instructions=clean_instructions,
            tone=payload.tone,
            language=payload.language,
            length=payload.length,
            context=clean_context,
            recipient=clean_recipient,
        )
        parsed, raw_output, model_used = self._run_json_operation(
            operation="regenerate",
            prompt_pair=prompt_pair,
            user_id=user_id,
            draft_id=payload.draft_id,
        )

        subject = _require_str(parsed, "subject")
        body = _require_str(parsed, "body")
        metadata = json.dumps(
            {
                "tone": payload.tone,
                "language": payload.language,
                "length": payload.length,
                "context": clean_context,
                "regenerated": True,
            }
        )

        if existing_entry is not None:
            self.history_repo.update_output(
                existing_entry, output_text=raw_output, metadata_json=metadata
            )
            history_id = existing_entry.id
        else:
            created = self.history_repo.create(
                user_id=user_id,
                draft_id=payload.draft_id,
                operation="generate",
                input_text=clean_prompt,
                output_text=raw_output,
                model_used=model_used,
                metadata_json=metadata,
            )
            history_id = created.id

        return RegenerateEmailResponse(
            subject=subject,
            body=body,
            model_used=model_used,
            history_id=history_id,
            draft_id=payload.draft_id,
        )

    def summarize_email(
        self, *, user_id: int, payload: SummarizeEmailRequest
    ) -> SummarizeEmailResponse:
        """Summarize an email and record user-scoped history."""
        self._validate_draft_exists(payload.draft_id, user_id)
        clean_email = sanitize_user_input(payload.email_text, max_length=20_000)
        detect_prompt_injection(clean_email)

        prompt_pair = build_summarize_prompt(
            email_text=clean_email,
            language=payload.language,
            detail=payload.detail,
        )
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
            metadata_json=json.dumps(
                {
                    "language": payload.language,
                    "detail": payload.detail,
                }
            ),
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

        detection = detect_email_language(clean_email)
        prompt_pair = build_improve_prompt(
            email_text=clean_email,
            detection=detection,
        )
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
            metadata_json=json.dumps(
                {
                    "detected_language": detection.primary_language,
                    "is_mixed": detection.is_mixed,
                }
            ),
        )
        return ImproveEmailResponse(
            improved_text=improved_text,
            changes_summary=changes_summary,
            model_used=model_used,
            history_id=history.id,
            draft_id=payload.draft_id,
        )
