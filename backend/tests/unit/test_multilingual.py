"""Unit tests for multilingual configuration, detection, and prompt building."""

from unittest.mock import MagicMock

import pytest
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.ai.client import AICompletionResult
from app.ai.languages import (
    DEFAULT_LANGUAGE,
    SUPPORTED_LANGUAGES,
    detect_email_language,
    validate_language,
)
from app.ai.prompts import (
    build_generate_prompt,
    build_improve_prompt,
    build_summarize_prompt,
)
from app.db.models.user import User
from app.repositories.draft_repository import DraftRepository
from app.repositories.history_repository import HistoryRepository
from app.schemas.email_ai import (
    GenerateEmailRequest,
    ImproveEmailRequest,
    SummarizeEmailRequest,
)
from app.services.email_ai_service import EmailAIService


def test_supported_languages_and_validation() -> None:
    """validate_language accepts supported languages case-insensitively and rejects others."""
    assert DEFAULT_LANGUAGE == "English"
    assert SUPPORTED_LANGUAGES == (
        "English",
        "Hindi",
        "Telugu",
        "Spanish",
        "French",
        "German",
    )
    assert validate_language("  hindi ") == "Hindi"
    assert validate_language("TELUGU") == "Telugu"

    with pytest.raises(ValueError, match="Unsupported language"):
        validate_language("Italian")


def test_schemas_default_to_english_and_reject_invalid_language() -> None:
    """Generate and Summarize schemas default to English and reject unsupported languages."""
    gen_default = GenerateEmailRequest(prompt="Request leave")
    sum_default = SummarizeEmailRequest(email_text="Meeting tomorrow at 10 AM.")
    assert gen_default.language == "English"
    assert sum_default.language == "English"

    with pytest.raises(ValidationError):
        GenerateEmailRequest(prompt="Request leave", language="Klingon")

    with pytest.raises(ValidationError):
        SummarizeEmailRequest(email_text="Hello", language="Portuguese")


def test_detect_email_language_for_scripts_and_mixed_input() -> None:
    """detect_email_language identifies Hindi, Telugu, English, Spanish, and mixed text."""
    hindi = detect_email_language("नमस्ते सर, कृपया मुझे दो दिन की छुट्टी दें।")
    assert hindi.primary_language == "Hindi"
    assert not hindi.is_mixed

    telugu = detect_email_language("నమస్కారం సర్, దయచేసి నాకు రెండు రోజులు సెలవు ఇవ్వండి.")
    assert telugu.primary_language == "Telugu"
    assert not telugu.is_mixed

    english = detect_email_language("Hello team, please review the meeting agenda for tomorrow.")
    assert english.primary_language == "English"
    assert not english.is_mixed

    spanish = detect_email_language("Hola equipo, por favor envíen los documentos para la reunión de mañana.")
    assert spanish.primary_language == "Spanish"
    assert not spanish.is_mixed

    mixed = detect_email_language("नमस्ते, please send the Q4 report by Friday.")
    assert mixed.is_mixed
    assert mixed.primary_language == "Hindi"

    uncertain = detect_email_language("OK")
    assert uncertain.is_uncertain


def test_multilingual_prompts_enforce_output_and_preservation_rules() -> None:
    """Prompts distinguish output language and instruct Improve not to translate."""
    for lang in ("Hindi", "Telugu", "Spanish"):
        gen_pair = build_generate_prompt(prompt="Ask for leave", language=lang)
        assert f"exclusively in {lang}" in gen_pair.system_prompt
        assert f"Output Language: {lang}" in gen_pair.user_prompt

        sum_pair = build_summarize_prompt(email_text="Long email", language=lang)
        assert f"exclusively in {lang}" in sum_pair.system_prompt
        assert "key_points" in sum_pair.system_prompt
        assert "action_items" in sum_pair.system_prompt
        assert f"Output Language: {lang}" in sum_pair.user_prompt

    hindi_det = detect_email_language("नमस्ते, कृपया रिपोर्ट भेजें।")
    imp_hindi = build_improve_prompt(email_text="नमस्ते", detection=hindi_det)
    assert "strictly in Hindi" in imp_hindi.system_prompt
    assert "Do NOT translate" in imp_hindi.system_prompt

    mixed_det = detect_email_language("నమస్కారం, please check this file.")
    imp_mixed = build_improve_prompt(email_text="నమస్కారం, please check.", detection=mixed_det)
    assert "mixed-language content" in imp_mixed.system_prompt
    assert "Do NOT translate" in imp_mixed.system_prompt


@pytest.mark.parametrize("language", ["English", "Hindi", "Telugu", "Spanish"])
def test_service_generate_and_summarize_pass_language_and_log_metadata(
    db_session: Session, test_user: User, language: str
) -> None:
    """EmailAIService passes selected language to prompts and saves it in history metadata."""
    mock_groq = MagicMock()
    mock_groq.chat_completion.side_effect = [
        AICompletionResult(
            content='{"alternatives": [{"subject": "Subj1", "body": "Body1"}, {"subject": "Subj2", "body": "Body2"}]}',
            model="openai/gpt-oss-20b",
            prompt_tokens=10,
            completion_tokens=20,
        ),
        AICompletionResult(
            content='{"summary": "Sum", "key_points": ["K1"], "action_items": ["A1"]}',
            model="openai/gpt-oss-20b",
            prompt_tokens=10,
            completion_tokens=20,
        ),
    ]
    service = EmailAIService(
        groq_client=mock_groq,
        history_repo=HistoryRepository(db_session),
        draft_repo=DraftRepository(db_session),
    )

    gen_res = service.generate_email(
        user_id=test_user.id,
        payload=GenerateEmailRequest(prompt="Write update", language=language),
    )
    sum_res = service.summarize_email(
        user_id=test_user.id,
        payload=SummarizeEmailRequest(email_text="Update text", language=language),
    )

    gen_hist = HistoryRepository(db_session).get_by_id_for_user(
        gen_res.history_id, test_user.id
    )
    sum_hist = HistoryRepository(db_session).get_by_id_for_user(
        sum_res.history_id, test_user.id
    )
    assert gen_hist is not None and f'"language": "{language}"' in (gen_hist.metadata_json or "")
    assert sum_hist is not None and f'"language": "{language}"' in (sum_hist.metadata_json or "")


def test_service_improve_preserves_detected_language_metadata(
    db_session: Session, test_user: User
) -> None:
    """improve_email detects input language and records it in history metadata."""
    mock_groq = MagicMock()
    mock_groq.chat_completion.return_value = AICompletionResult(
        content='{"improved_text": "నమస్కారం సర్.", "changes_summary": ["Improved"]}',
        model="openai/gpt-oss-20b",
        prompt_tokens=10,
        completion_tokens=20,
    )
    service = EmailAIService(
        groq_client=mock_groq,
        history_repo=HistoryRepository(db_session),
        draft_repo=DraftRepository(db_session),
    )
    res = service.improve_email(
        user_id=test_user.id,
        payload=ImproveEmailRequest(email_text="నమస్కారం సర్"),
    )
    hist = HistoryRepository(db_session).get_by_id_for_user(res.history_id, test_user.id)
    assert hist is not None
    assert '"detected_language": "Telugu"' in (hist.metadata_json or "")
