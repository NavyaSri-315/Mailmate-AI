"""Unit, service, and API tests for Phase 11 Prompt Enhancement & Generate simplification."""

from typing import Dict
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.ai.client import AICompletionResult
from app.ai.prompts import build_enhance_prompt
from app.api.deps import get_groq_client
from app.core.auth import hash_password
from app.core.config import Settings
from app.core.exceptions import ExternalServiceError
from app.db.models.user import User
from app.db.session import get_db
from app.main import create_app
from app.repositories.draft_repository import DraftRepository
from app.repositories.history_repository import HistoryRepository
from app.repositories.user_repository import UserRepository
from app.schemas.email_ai import EnhancePromptRequest, GenerateEmailRequest
from app.services.email_ai_service import EmailAIService


def _create_test_user(db_session: Session, email: str = "enhance@example.com") -> User:
    repo = UserRepository(db_session)
    user = repo.create(
        email=email,
        full_name="Enhance Tester",
        hashed_password=hash_password("StrongPass123!"),
    )
    db_session.commit()
    return user


def _client_with_mock_groq(
    test_settings: Settings, db_session: Session, mock_groq: MagicMock
) -> TestClient:
    app = create_app(settings=test_settings)
    app.dependency_overrides[get_db] = lambda: db_session
    app.dependency_overrides[get_groq_client] = lambda: mock_groq
    return TestClient(app)


def test_build_enhance_prompt_cases() -> None:
    """Prompt enhancement builder clarifies intent without injecting tone, length, language, or salutations."""
    cases = [
        (
            "i am going to attend a marrige of my brothers so i will not go to clg for about 10 days , write an email to my hod of cse dep",
            "formal",
            "Hindi",
            "Medium",
        ),
        ("ask for assignment deadline extension for 1 week", "professional", "French", "Medium"),
        ("tell manager sick today", "professional", "English", "Small"),
        ("ask prof for meeting tomorrow at 3pm about project", "formal", "Telugu", "Medium"),
        ("invite my friend rohan for weekend coffee", "friendly", "Spanish", "Large"),
    ]
    for raw_prompt, tone, language, length in cases:
        pair = build_enhance_prompt(
            prompt=raw_prompt,
            tone=tone,
            language=language,
            length=length,
        )
        assert "Do NOT add tone instructions" in pair.system_prompt
        assert "Do NOT add language instructions" in pair.system_prompt
        assert "Do NOT add length instructions" in pair.system_prompt
        assert "Do NOT add salutations" in pair.system_prompt
        assert "Do NOT add generic style or formatting instructions" in pair.system_prompt
        assert "Do NOT invent names, dates, reasons, durations, or facts" in pair.system_prompt
        assert "Do NOT generate the actual email" in pair.system_prompt
        assert "keeping approximate durations as approximate" in pair.system_prompt
        assert "Head of the CSE Department" in pair.system_prompt
        assert f"Selected Tone: {tone}" not in pair.user_prompt
        assert f"Selected Length: {length}" not in pair.user_prompt
        assert f"Selected Output Language: {language}" not in pair.user_prompt
        assert raw_prompt in pair.user_prompt


def test_enhance_prompt_schema_validation() -> None:
    """Empty/whitespace prompts and unsupported language or length must fail validation."""
    with pytest.raises(ValidationError):
        EnhancePromptRequest(prompt="   ")

    with pytest.raises(ValidationError):
        EnhancePromptRequest(prompt="Write leave email", language="Klingon")

    with pytest.raises(ValidationError):
        EnhancePromptRequest(prompt="Write leave email", length="Huge")

    # GenerateEmailRequest no longer requires recipient or context
    gen_req = GenerateEmailRequest(prompt="I need 10 days leave. Write an email to my HOD.")
    assert gen_req.recipient is None
    assert gen_req.context is None


def test_enhance_prompt_service_creates_no_history_or_drafts(db_session: Session) -> None:
    """Enhancing a prompt must not create any history or draft records."""
    user = _create_test_user(db_session)
    history_repo = HistoryRepository(db_session)
    draft_repo = DraftRepository(db_session)

    mock_groq = MagicMock()
    mock_groq.chat_completion.return_value = AICompletionResult(
        content='{"enhanced_prompt": "Write a formal leave request email to the Head of Department requesting 10 days of leave to attend a family wedding. Use a respectful salutation and do not invent dates."}',
        model="secret-internal-model",
        prompt_tokens=15,
        completion_tokens=30,
    )

    service = EmailAIService(
        groq_client=mock_groq,
        history_repo=history_repo,
        draft_repo=draft_repo,
    )
    result = service.enhance_prompt(
        user_id=user.id,
        payload=EnhancePromptRequest(
            prompt="10 days i go to marriage so write an email for my hod",
            tone="formal",
            language="English",
            length="Medium",
        ),
    )

    assert result.original_prompt == "10 days i go to marriage so write an email for my hod"
    assert "Head of Department" in result.enhanced_prompt
    assert not hasattr(result, "model_used")
    assert history_repo.list_all_for_user(user_id=user.id) == []
    assert draft_repo.list_all_for_user(user_id=user.id) == []


def test_enhance_prompt_api_auth_success_and_error_handling(
    test_settings: Settings, db_session: Session, auth_headers: Dict[str, str]
) -> None:
    """POST /api/v1/enhance-prompt requires auth, hides model names, and handles LLM failures."""
    mock_groq = MagicMock()
    mock_groq.chat_completion.side_effect = [
        AICompletionResult(
            content='{"enhanced_prompt": "Write a concise professional email to your manager informing them you are unwell and unable to attend work today."}',
            model="internal-model-name",
            prompt_tokens=10,
            completion_tokens=20,
        ),
        AICompletionResult(
            content="not valid json",
            model="internal-model-name",
            prompt_tokens=10,
            completion_tokens=5,
        ),
        ExternalServiceError("AI provider timed out."),
    ]

    with _client_with_mock_groq(test_settings, db_session, mock_groq) as client:
        # Unauthenticated request rejected
        unauth = client.post(
            "/api/v1/enhance-prompt",
            json={"prompt": "tell manager sick today"},
        )
        assert unauth.status_code == 401

        # Empty prompt rejected with 422
        invalid = client.post(
            "/api/v1/enhance-prompt",
            headers=auth_headers,
            json={"prompt": "   "},
        )
        assert invalid.status_code == 422

        # Valid request succeeds without exposing model_used or creating history/drafts
        ok = client.post(
            "/api/v1/enhance-prompt",
            headers=auth_headers,
            json={
                "prompt": "tell manager sick today",
                "tone": "professional",
                "language": "English",
                "length": "Small",
            },
        )
        assert ok.status_code == 200
        body = ok.json()
        assert body["original_prompt"] == "tell manager sick today"
        assert "manager" in body["enhanced_prompt"].lower()
        assert "model_used" not in body

        assert client.get("/api/v1/history", headers=auth_headers).json()["count"] == 0
        assert client.get("/api/v1/drafts", headers=auth_headers).json()["items"] == []

        # Malformed JSON from LLM returns 502
        bad_json = client.post(
            "/api/v1/enhance-prompt",
            headers=auth_headers,
            json={"prompt": "tell manager sick today"},
        )
        assert bad_json.status_code == 502

        # Provider failure returns 502
        provider_err = client.post(
            "/api/v1/enhance-prompt",
            headers=auth_headers,
            json={"prompt": "tell manager sick today"},
        )
        assert provider_err.status_code == 502
