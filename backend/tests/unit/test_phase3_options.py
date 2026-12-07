"""Unit tests for Phase 3 generation length and summary detail options."""

import json
from unittest.mock import MagicMock

import pytest
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.ai.client import AICompletionResult
from app.ai.languages import SUPPORTED_LANGUAGES
from app.ai.prompts import build_generate_prompt, build_summarize_prompt
from app.db.models.user import User
from app.repositories.draft_repository import DraftRepository
from app.repositories.history_repository import HistoryRepository
from app.schemas.email_ai import (
    DEFAULT_GENERATION_LENGTH,
    DEFAULT_SUMMARY_DETAIL,
    GenerateEmailRequest,
    SummarizeEmailRequest,
)
from app.services.email_ai_service import EmailAIService


def test_schema_defaults_and_invalid_length_detail_rejection() -> None:
    """Schemas default to Medium/Brief, normalize case, and reject invalid choices."""
    gen_default = GenerateEmailRequest(prompt="Schedule a team meeting")
    sum_default = SummarizeEmailRequest(email_text="Please review the attached notes.")
    assert gen_default.length == DEFAULT_GENERATION_LENGTH == "Medium"
    assert sum_default.detail == DEFAULT_SUMMARY_DETAIL == "Brief"

    assert GenerateEmailRequest(prompt="Hi", length="  small ").length == "Small"
    assert SummarizeEmailRequest(email_text="Hi", detail="detailed").detail == "Detailed"

    with pytest.raises(ValidationError):
        GenerateEmailRequest(prompt="Hi", length="ExtraLarge")

    with pytest.raises(ValidationError):
        SummarizeEmailRequest(email_text="Hi", detail="Exhaustive")


@pytest.mark.parametrize("length", ["Small", "Medium", "Large"])
def test_generate_prompt_includes_length_and_language(length: str) -> None:
    """build_generate_prompt embeds length guidance alongside output language."""
    pair = build_generate_prompt(
        prompt="Request project update",
        tone="professional",
        language="Hindi",
        length=length,
    )
    assert f"Length requirement ({length})" in pair.system_prompt
    assert f"Length: {length}" in pair.user_prompt
    assert "exclusively in Hindi" in pair.system_prompt


@pytest.mark.parametrize("detail", ["Brief", "Detailed"])
def test_summarize_prompt_includes_detail_and_language(detail: str) -> None:
    """build_summarize_prompt embeds detail guidance alongside output language."""
    pair = build_summarize_prompt(
        email_text="Long project update email.",
        language="Telugu",
        detail=detail,
    )
    assert f"Detail requirement ({detail})" in pair.system_prompt
    assert f"Summary Detail: {detail}" in pair.user_prompt
    assert "exclusively in Telugu" in pair.system_prompt


@pytest.mark.parametrize("language", SUPPORTED_LANGUAGES)
def test_all_six_languages_work_with_length_and_detail(
    db_session: Session, test_user: User, language: str
) -> None:
    """All six supported languages combine cleanly with Small/Large and Brief/Detailed."""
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
        payload=GenerateEmailRequest(
            prompt="Confirm meeting", language=language, length="Large"
        ),
    )
    sum_res = service.summarize_email(
        user_id=test_user.id,
        payload=SummarizeEmailRequest(
            email_text="Meeting notes...", language=language, detail="Detailed"
        ),
    )

    hist_repo = HistoryRepository(db_session)
    gen_meta = json.loads(
        hist_repo.get_by_id_for_user(gen_res.history_id, test_user.id).metadata_json
    )
    sum_meta = json.loads(
        hist_repo.get_by_id_for_user(sum_res.history_id, test_user.id).metadata_json
    )
    assert gen_meta["language"] == language
    assert gen_meta["length"] == "Large"
    assert sum_meta["language"] == language
    assert sum_meta["detail"] == "Detailed"
