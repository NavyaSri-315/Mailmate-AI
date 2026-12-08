"""Unit tests for user-scoped EmailAIService with mocked GroqClient."""

from unittest.mock import MagicMock

import pytest
from sqlalchemy.orm import Session

from app.ai.client import AICompletionResult
from app.core.exceptions import ExternalServiceError, NotFoundError
from app.db.models.user import User
from app.repositories.draft_repository import DraftRepository
from app.repositories.history_repository import HistoryRepository
from app.schemas.email_ai import (
    GenerateEmailRequest,
    ImproveEmailRequest,
    SummarizeEmailRequest,
)
from app.services.email_ai_service import EmailAIService


def _make_service(db_session: Session, content: str) -> tuple[EmailAIService, MagicMock]:
    mock_groq = MagicMock()
    mock_groq.chat_completion.return_value = AICompletionResult(
        content=content,
        model="openai/gpt-oss-20b",
        prompt_tokens=20,
        completion_tokens=30,
    )
    service = EmailAIService(
        groq_client=mock_groq,
        history_repo=HistoryRepository(db_session),
        draft_repo=DraftRepository(db_session),
    )
    return service, mock_groq


def test_generate_email_persists_history(
    db_session: Session, test_user: User
) -> None:
    """generate_email returns 2 alternatives and saves a single EmailHistory record."""
    service, _ = _make_service(
        db_session,
        '{"alternatives": [{"subject": "Project Kickoff", "body": "Hi team, let us start."}, {"subject": "Kickoff Sync", "body": "Hello everyone, ready to begin."}]}',
    )
    res = service.generate_email(
        user_id=test_user.id,
        payload=GenerateEmailRequest(
            prompt="Announce project kickoff", tone="professional"
        ),
    )

    assert len(res.alternatives) == 2
    assert res.alternatives[0].subject == "Project Kickoff"
    assert res.alternatives[1].subject == "Kickoff Sync"
    assert res.model_used == "openai/gpt-oss-20b"
    assert res.history_id >= 1

    history = HistoryRepository(db_session).get_by_id_for_user(
        res.history_id, test_user.id
    )
    assert history is not None
    assert history.operation == "generate"
    assert history.user_id == test_user.id


def test_generate_email_with_draft_association(
    db_session: Session, test_user: User
) -> None:
    """generate_email links history to draft_id when owned by user."""
    draft = DraftRepository(db_session).create(
        user_id=test_user.id, body="Initial draft."
    )
    service, _ = _make_service(
        db_session,
        '{"alternatives": [{"subject": "Follow-up", "body": "Could you please share the report?"}, {"subject": "Report Request", "body": "Hi, kindly send the report."}]}',
    )
    res = service.generate_email(
        user_id=test_user.id,
        payload=GenerateEmailRequest(
            prompt="Ask politely for the report",
            tone="polite",
            draft_id=draft.id,
        ),
    )

    assert res.alternatives[0].subject == "Follow-up"
    assert res.alternatives[0].body == "Could you please share the report?"
    assert res.draft_id == draft.id
    history = HistoryRepository(db_session).get_by_id_for_user(
        res.history_id, test_user.id
    )
    assert history is not None
    assert history.draft_id == draft.id


def test_summarize_and_improve_email(
    db_session: Session, test_user: User
) -> None:
    """summarize_email and improve_email parse structured fields and log history."""
    sum_service, _ = _make_service(
        db_session,
        '{"summary": "Budget approved.", "key_points": ["Q4 approved"], "action_items": ["Send invoice"]}',
    )
    sum_res = sum_service.summarize_email(
        user_id=test_user.id,
        payload=SummarizeEmailRequest(email_text="Long budget discussion..."),
    )
    assert sum_res.summary == "Budget approved."
    assert sum_res.key_points == ["Q4 approved"]
    assert sum_res.action_items == ["Send invoice"]

    imp_service, _ = _make_service(
        db_session,
        '{"improved_text": "I have a question.", "changes_summary": ["Fixed verb agreement"]}',
    )
    imp_res = imp_service.improve_email(
        user_id=test_user.id,
        payload=ImproveEmailRequest(email_text="I has a question."),
    )
    assert imp_res.improved_text == "I have a question."
    assert imp_res.changes_summary == ["Fixed verb agreement"]


def test_missing_draft_id_raises_not_found_without_calling_ai(
    db_session: Session, test_user: User
) -> None:
    """Nonexistent draft_id fails fast with NotFoundError and skips Groq."""
    service, mock_groq = _make_service(db_session, '{"subject": "A", "body": "B"}')

    with pytest.raises(NotFoundError):
        service.generate_email(
            user_id=test_user.id,
            payload=GenerateEmailRequest(prompt="Write email", draft_id=99999),
        )

    mock_groq.chat_completion.assert_not_called()
    assert HistoryRepository(db_session).list_all_for_user(user_id=test_user.id) == []


def test_failed_or_malformed_ai_does_not_create_history(
    db_session: Session, test_user: User
) -> None:
    """AI errors or missing JSON fields must not leave misleading history rows."""
    history_repo = HistoryRepository(db_session)

    failing_groq = MagicMock()
    failing_groq.chat_completion.side_effect = ExternalServiceError("Groq timeout")
    failing_service = EmailAIService(
        groq_client=failing_groq,
        history_repo=history_repo,
        draft_repo=DraftRepository(db_session),
    )
    with pytest.raises(ExternalServiceError):
        failing_service.generate_email(
            user_id=test_user.id, payload=GenerateEmailRequest(prompt="Hello")
        )
    assert history_repo.list_all_for_user(user_id=test_user.id) == []

    bad_json_service, _ = _make_service(db_session, '{"subject": "Only subject"}')
    with pytest.raises(ExternalServiceError):
        bad_json_service.generate_email(
            user_id=test_user.id, payload=GenerateEmailRequest(prompt="Hello")
        )
    assert history_repo.list_all_for_user(user_id=test_user.id) == []

    bad_sum_service, _ = _make_service(
        db_session,
        '{"summary": "Ok", "key_points": "not-a-list", "action_items": []}',
    )
    with pytest.raises(ExternalServiceError):
        bad_sum_service.summarize_email(
            user_id=test_user.id, payload=SummarizeEmailRequest(email_text="Hello")
        )
    assert history_repo.list_all_for_user(user_id=test_user.id) == []

    bad_imp_service, _ = _make_service(
        db_session, '{"improved_text": "   ", "changes_summary": []}'
    )
    with pytest.raises(ExternalServiceError):
        bad_imp_service.improve_email(
            user_id=test_user.id, payload=ImproveEmailRequest(email_text="Hello")
        )
    assert history_repo.list_all_for_user(user_id=test_user.id) == []


def test_generate_email_retries_and_normalizes_alternatives(
    db_session: Session, test_user: User
) -> None:
    """generate_email retries once on invalid alternatives and accepts valid 2-item response."""
    mock_groq = MagicMock()
    mock_groq.chat_completion.side_effect = [
        AICompletionResult(
            content='{"alternatives": [{"subject": "Only One", "body": "Single option"}]}',
            model="openai/gpt-oss-20b",
            prompt_tokens=10,
            completion_tokens=15,
        ),
        AICompletionResult(
            content='{"options": [{"subject": "Opt 1", "body": "Body 1"}, {"subject": "Opt 2", "body": "Body 2"}]}',
            model="openai/gpt-oss-20b",
            prompt_tokens=12,
            completion_tokens=20,
        ),
    ]
    service = EmailAIService(
        groq_client=mock_groq,
        history_repo=HistoryRepository(db_session),
        draft_repo=DraftRepository(db_session),
    )

    res = service.generate_email(
        user_id=test_user.id,
        payload=GenerateEmailRequest(prompt="Schedule a team sync"),
    )
    assert mock_groq.chat_completion.call_count == 2
    assert len(res.alternatives) == 2
    assert res.alternatives[0].subject == "Opt 1"
    assert res.alternatives[1].subject == "Opt 2"


def test_generate_email_parses_fenced_prose_and_pair_keys(
    db_session: Session, test_user: User
) -> None:
    """generate_email extracts fenced JSON wrapped in prose and pair-keyed objects."""
    prose_service, _ = _make_service(
        db_session,
        'Here are two email alternatives:\n```json\n{"alternatives": [{"subject": "S1", "body": "B1"}, {"subject": "S2", "body": "B2"}]}\n```\nHope this helps!',
    )
    res1 = prose_service.generate_email(
        user_id=test_user.id,
        payload=GenerateEmailRequest(prompt="Send a reminder"),
    )
    assert [a.subject for a in res1.alternatives] == ["S1", "S2"]

    pair_service, _ = _make_service(
        db_session,
        '{"email_1": {"subject": "Pair 1", "body": "Body 1"}, "email_2": {"subject": "Pair 2", "body": "Body 2"}}',
    )
    res2 = pair_service.generate_email(
        user_id=test_user.id,
        payload=GenerateEmailRequest(prompt="Send a follow-up"),
    )
    assert [a.subject for a in res2.alternatives] == ["Pair 1", "Pair 2"]


def test_generate_email_retries_malformed_json_and_rejects_duplicates(
    db_session: Session, test_user: User
) -> None:
    """generate_email retries once on malformed JSON, rejects duplicate options, and does not retry rate limits."""
    mock_groq = MagicMock()
    mock_groq.chat_completion.side_effect = [
        AICompletionResult(
            content="Not JSON at all",
            model="openai/gpt-oss-20b",
            prompt_tokens=10,
            completion_tokens=10,
        ),
        AICompletionResult(
            content='{"alternatives": [{"subject": "Recovered 1", "body": "Body A"}, {"subject": "Recovered 2", "body": "Body B"}]}',
            model="openai/gpt-oss-20b",
            prompt_tokens=10,
            completion_tokens=15,
        ),
    ]
    service = EmailAIService(
        groq_client=mock_groq,
        history_repo=HistoryRepository(db_session),
        draft_repo=DraftRepository(db_session),
    )
    res = service.generate_email(
        user_id=test_user.id,
        payload=GenerateEmailRequest(prompt="Request meeting"),
    )
    assert mock_groq.chat_completion.call_count == 2
    assert res.alternatives[0].subject == "Recovered 1"

    dup_service, dup_groq = _make_service(
        db_session,
        '{"alternatives": [{"subject": "Same", "body": "Identical"}, {"subject": "Same", "body": "Identical"}]}',
    )
    with pytest.raises(ExternalServiceError):
        dup_service.generate_email(
            user_id=test_user.id,
            payload=GenerateEmailRequest(prompt="Duplicate check"),
        )
    assert dup_groq.chat_completion.call_count == 2

    rate_groq = MagicMock()
    rate_groq.chat_completion.side_effect = ExternalServiceError(
        "AI service rate limit reached. Please try again shortly."
    )
    rate_service = EmailAIService(
        groq_client=rate_groq,
        history_repo=HistoryRepository(db_session),
        draft_repo=DraftRepository(db_session),
    )
    with pytest.raises(ExternalServiceError, match="rate limit"):
        rate_service.generate_email(
            user_id=test_user.id,
            payload=GenerateEmailRequest(prompt="Rate limit check"),
        )
    assert rate_groq.chat_completion.call_count == 1


