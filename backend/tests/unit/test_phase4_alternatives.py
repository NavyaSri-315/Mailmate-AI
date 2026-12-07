"""Unit and service tests for Phase 4 two-alternative generation and contextual regeneration."""

from unittest.mock import MagicMock

import pytest
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.ai.client import AICompletionResult
from app.ai.prompts import build_generate_prompt, build_regenerate_prompt
from app.core.exceptions import ExternalServiceError, NotFoundError
from app.db.models.user import User
from app.repositories.draft_repository import DraftRepository
from app.repositories.history_repository import HistoryRepository
from app.repositories.user_repository import UserRepository
from app.core.auth import hash_password
from app.schemas.email_ai import (
    GenerateEmailRequest,
    RegenerateEmailRequest,
    SelectGeneratedEmailRequest,
)
from app.services.email_ai_service import EmailAIService


def test_prompts_for_two_alternatives_and_regeneration() -> None:
    """Prompt builders enforce 2 distinct alternatives and contextual regeneration."""
    gen_pair = build_generate_prompt(
        prompt="Ask for project deadline extension",
        tone="formal",
        language="Spanish",
        length="Small",
    )
    assert "TWO genuinely distinct email alternatives" in gen_pair.system_prompt
    assert '"alternatives"' in gen_pair.system_prompt
    assert "exclusively in Spanish" in gen_pair.system_prompt
    assert "Length requirement (Small)" in gen_pair.system_prompt

    reg_pair = build_regenerate_prompt(
        original_prompt="Ask for project deadline extension",
        selected_subject="Solicitud de prórroga",
        selected_body="Estimado jefe, necesito más tiempo.",
        modification_instructions="Hazlo más corto",
        tone="formal",
        language="Spanish",
        length="Small",
    )
    assert "Solicitud de prórroga" in reg_pair.user_prompt
    assert "Estimado jefe, necesito más tiempo." in reg_pair.user_prompt
    assert "Hazlo más corto" in reg_pair.user_prompt
    assert "exclusively in Spanish" in reg_pair.system_prompt


def test_regenerate_schema_rejects_blank_modification_instructions() -> None:
    """Empty or whitespace-only modification instructions must fail validation."""
    with pytest.raises(ValidationError):
        RegenerateEmailRequest(
            original_prompt="Ask for leave",
            selected_subject="Leave",
            selected_body="Body",
            modification_instructions="   ",
        )


@pytest.mark.parametrize(
    "bad_json",
    [
        '{"subject": "Only one", "body": "Legacy format"}',
        '{"alternatives": [{"subject": "Only 1", "body": "Body 1"}]}',
        '{"alternatives": [{"subject": "1", "body": "B1"}, {"subject": "2", "body": "B2"}, {"subject": "3", "body": "B3"}]}',
        '{"alternatives": [{"subject": "1", "body": ""}, {"subject": "2", "body": "B2"}]}',
    ],
)
def test_malformed_alternatives_raise_error_without_history(
    db_session: Session, test_user: User, bad_json: str
) -> None:
    """Malformed or wrong-count alternatives raise ExternalServiceError with 0 history rows."""
    mock_groq = MagicMock()
    mock_groq.chat_completion.return_value = AICompletionResult(
        content=bad_json,
        model="openai/gpt-oss-20b",
        prompt_tokens=10,
        completion_tokens=10,
    )
    history_repo = HistoryRepository(db_session)
    service = EmailAIService(
        groq_client=mock_groq,
        history_repo=history_repo,
        draft_repo=DraftRepository(db_session),
    )

    with pytest.raises(ExternalServiceError):
        service.generate_email(
            user_id=test_user.id,
            payload=GenerateEmailRequest(prompt="Write email"),
        )
    assert history_repo.list_all_for_user(user_id=test_user.id) == []


def test_select_and_repeated_regeneration_update_single_history_record(
    db_session: Session, test_user: User
) -> None:
    """Initial generation, selection, and repeated regenerations keep exactly 1 history row."""
    mock_groq = MagicMock()
    mock_groq.chat_completion.side_effect = [
        AICompletionResult(
            content='{"alternatives": [{"subject": "Opt 1", "body": "Body 1"}, {"subject": "Opt 2", "body": "Body 2"}]}',
            model="openai/gpt-oss-20b",
            prompt_tokens=10,
            completion_tokens=20,
        ),
        AICompletionResult(
            content='{"subject": "Opt 2 Revised 1", "body": "Polite Body 2"}',
            model="openai/gpt-oss-20b",
            prompt_tokens=15,
            completion_tokens=25,
        ),
        AICompletionResult(
            content='{"subject": "Opt 2 Revised 2", "body": "Shorter Polite Body 2"}',
            model="openai/gpt-oss-20b",
            prompt_tokens=15,
            completion_tokens=20,
        ),
    ]
    history_repo = HistoryRepository(db_session)
    service = EmailAIService(
        groq_client=mock_groq,
        history_repo=history_repo,
        draft_repo=DraftRepository(db_session),
    )

    gen = service.generate_email(
        user_id=test_user.id,
        payload=GenerateEmailRequest(
            prompt="Ask for leave", tone="formal", language="Hindi", length="Small"
        ),
    )
    assert len(gen.alternatives) == 2
    assert history_repo.count_all_for_user(user_id=test_user.id) == 1

    # Select Option 2
    sel = service.select_generated_email(
        user_id=test_user.id,
        payload=SelectGeneratedEmailRequest(
            history_id=gen.history_id,
            subject=gen.alternatives[1].subject,
            body=gen.alternatives[1].body,
        ),
    )
    assert sel.history_id == gen.history_id
    assert history_repo.count_all_for_user(user_id=test_user.id) == 1

    # First regeneration
    reg1 = service.regenerate_email(
        user_id=test_user.id,
        payload=RegenerateEmailRequest(
            history_id=gen.history_id,
            original_prompt="Ask for leave",
            selected_subject=sel.subject,
            selected_body=sel.body,
            modification_instructions="Make it more polite",
            tone="formal",
            language="Hindi",
            length="Small",
        ),
    )
    assert reg1.subject == "Opt 2 Revised 1"
    assert reg1.history_id == gen.history_id
    assert history_repo.count_all_for_user(user_id=test_user.id) == 1

    # Second regeneration uses latest revision (reg1) as input context
    reg2 = service.regenerate_email(
        user_id=test_user.id,
        payload=RegenerateEmailRequest(
            history_id=gen.history_id,
            original_prompt="Ask for leave",
            selected_subject=reg1.subject,
            selected_body=reg1.body,
            modification_instructions="Make it shorter",
            tone="formal",
            language="Hindi",
            length="Small",
        ),
    )
    assert reg2.subject == "Opt 2 Revised 2"
    assert reg2.history_id == gen.history_id
    assert history_repo.count_all_for_user(user_id=test_user.id) == 1

    # Verify the 3rd Groq call received reg1's subject & body
    third_call_user_prompt = mock_groq.chat_completion.call_args_list[2].kwargs["user_prompt"]
    assert "Opt 2 Revised 1" in third_call_user_prompt
    assert "Polite Body 2" in third_call_user_prompt

    # Verify final history row stores the latest revision
    final_entry = history_repo.get_by_id_for_user(gen.history_id, test_user.id)
    assert final_entry is not None
    assert "Opt 2 Revised 2" in final_entry.output_text


def test_cross_user_history_selection_and_regeneration_rejected(
    db_session: Session, test_user: User
) -> None:
    """User B cannot select or regenerate User A's history_id."""
    other_user = UserRepository(db_session).create(
        email="other@example.com",
        hashed_password=hash_password("StrongPass123!"),
    )
    history_repo = HistoryRepository(db_session)
    entry = history_repo.create(
        user_id=test_user.id,
        operation="generate",
        input_text="Prompt",
        output_text="{}",
        model_used="openai/gpt-oss-20b",
    )
    mock_groq = MagicMock()
    service = EmailAIService(
        groq_client=mock_groq,
        history_repo=history_repo,
        draft_repo=DraftRepository(db_session),
    )

    with pytest.raises(NotFoundError):
        service.select_generated_email(
            user_id=other_user.id,
            payload=SelectGeneratedEmailRequest(
                history_id=entry.id, subject="Hi", body="Hijack"
            ),
        )

    with pytest.raises(NotFoundError):
        service.regenerate_email(
            user_id=other_user.id,
            payload=RegenerateEmailRequest(
                history_id=entry.id,
                original_prompt="Prompt",
                selected_subject="Hi",
                selected_body="Hijack",
                modification_instructions="Shorter",
            ),
        )
    mock_groq.chat_completion.assert_not_called()
