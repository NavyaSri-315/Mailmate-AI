"""Unit tests for EmailAIService with mocked GroqClient."""

from unittest.mock import MagicMock

import pytest
from sqlalchemy.orm import Session

from app.ai.client import AICompletionResult
from app.core.exceptions import ExternalServiceError, NotFoundError
from app.repositories.draft_repository import DraftRepository
from app.repositories.history_repository import HistoryRepository
from app.schemas.email_ai import (
    GenerateEmailRequest,
    ImproveEmailRequest,
    RewriteEmailRequest,
    SummarizeEmailRequest,
)
from app.services.email_ai_service import EmailAIService


def _make_service(db_session: Session, content: str) -> tuple[EmailAIService, MagicMock]:
    mock_groq = MagicMock()
    mock_groq.chat_completion.return_value = AICompletionResult(
        content=content,
        model="llama-3.3-70b-versatile",
        prompt_tokens=20,
        completion_tokens=30,
    )
    service = EmailAIService(
        groq_client=mock_groq,
        history_repo=HistoryRepository(db_session),
        draft_repo=DraftRepository(db_session),
    )
    return service, mock_groq


def test_generate_email_persists_history(db_session: Session) -> None:
    """generate_email returns subject/body and saves an EmailHistory record."""
    service, _ = _make_service(
        db_session, '{"subject": "Project Kickoff", "body": "Hi team, let us start."}'
    )
    res = service.generate_email(
        GenerateEmailRequest(prompt="Announce project kickoff", tone="professional")
    )

    assert res.subject == "Project Kickoff"
    assert res.body == "Hi team, let us start."
    assert res.model_used == "llama-3.3-70b-versatile"
    assert res.history_id >= 1

    history = HistoryRepository(db_session).get_by_id(res.history_id)
    assert history is not None
    assert history.operation == "generate"


def test_rewrite_email_with_draft_association(db_session: Session) -> None:
    """rewrite_email links history to draft_id when provided."""
    draft = DraftRepository(db_session).create(body="Send the report ASAP.")
    service, _ = _make_service(
        db_session, '{"subject": "", "body": "Could you please share the report?"}'
    )
    res = service.rewrite_email(
        RewriteEmailRequest(
            email_text="Send the report ASAP.",
            tone="polite",
            draft_id=draft.id,
        )
    )

    assert res.subject is None
    assert res.body == "Could you please share the report?"
    assert res.draft_id == draft.id
    history = HistoryRepository(db_session).get_by_id(res.history_id)
    assert history is not None
    assert history.draft_id == draft.id


def test_summarize_and_improve_email(db_session: Session) -> None:
    """summarize_email and improve_email parse structured fields and log history."""
    sum_service, _ = _make_service(
        db_session,
        '{"summary": "Budget approved.", "key_points": ["Q4 approved"], "action_items": ["Send invoice"]}',
    )
    sum_res = sum_service.summarize_email(
        SummarizeEmailRequest(email_text="Long budget discussion...")
    )
    assert sum_res.summary == "Budget approved."
    assert sum_res.key_points == ["Q4 approved"]
    assert sum_res.action_items == ["Send invoice"]

    imp_service, _ = _make_service(
        db_session,
        '{"improved_text": "I have a question.", "changes_summary": ["Fixed verb agreement"]}',
    )
    imp_res = imp_service.improve_email(
        ImproveEmailRequest(email_text="I has a question.")
    )
    assert imp_res.improved_text == "I have a question."
    assert imp_res.changes_summary == ["Fixed verb agreement"]


def test_missing_draft_id_raises_not_found_without_calling_ai(
    db_session: Session,
) -> None:
    """Nonexistent draft_id fails fast with NotFoundError and skips Groq."""
    service, mock_groq = _make_service(db_session, '{"subject": "A", "body": "B"}')

    with pytest.raises(NotFoundError):
        service.generate_email(
            GenerateEmailRequest(prompt="Write email", draft_id=99999)
        )

    mock_groq.chat_completion.assert_not_called()
    assert HistoryRepository(db_session).list_all() == []


def test_failed_or_malformed_ai_does_not_create_history(db_session: Session) -> None:
    """AI errors or missing JSON fields must not leave misleading history rows."""
    history_repo = HistoryRepository(db_session)

    # Case 1: GroqClient raises ExternalServiceError
    failing_groq = MagicMock()
    failing_groq.chat_completion.side_effect = ExternalServiceError("Groq timeout")
    failing_service = EmailAIService(
        groq_client=failing_groq,
        history_repo=history_repo,
        draft_repo=DraftRepository(db_session),
    )
    with pytest.raises(ExternalServiceError):
        failing_service.generate_email(GenerateEmailRequest(prompt="Hello"))
    assert history_repo.list_all() == []

    # Case 2: Groq returns JSON missing required 'body' key
    bad_json_service, _ = _make_service(db_session, '{"subject": "Only subject"}')
    with pytest.raises(ExternalServiceError):
        bad_json_service.generate_email(GenerateEmailRequest(prompt="Hello"))
    assert history_repo.list_all() == []

    # Case 3: summarize_email with non-list key_points
    bad_sum_service, _ = _make_service(
        db_session,
        '{"summary": "Ok", "key_points": "not-a-list", "action_items": []}',
    )
    with pytest.raises(ExternalServiceError):
        bad_sum_service.summarize_email(SummarizeEmailRequest(email_text="Hello"))
    assert history_repo.list_all() == []

    # Case 4: improve_email with blank improved_text
    bad_imp_service, _ = _make_service(
        db_session, '{"improved_text": "   ", "changes_summary": []}'
    )
    with pytest.raises(ExternalServiceError):
        bad_imp_service.improve_email(ImproveEmailRequest(email_text="Hello"))
    assert history_repo.list_all() == []
