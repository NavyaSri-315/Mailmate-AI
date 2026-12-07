"""API integration tests for authenticated Priority 1 AI endpoints."""

from typing import Dict
from unittest.mock import MagicMock

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.ai.client import AICompletionResult
from app.api.deps import get_groq_client
from app.core.config import Settings
from app.core.exceptions import ExternalServiceError
from app.db.session import get_db
from app.main import create_app


def _client_with_mock_groq(
    test_settings: Settings, db_session: Session, mock_groq: MagicMock
) -> TestClient:
    app = create_app(settings=test_settings)
    app.dependency_overrides[get_db] = lambda: db_session
    app.dependency_overrides[get_groq_client] = lambda: mock_groq
    return TestClient(app)


def test_priority_1_ai_endpoints_success_and_history(
    test_settings: Settings, db_session: Session, auth_headers: Dict[str, str]
) -> None:
    """All four Priority 1 AI endpoints return 200 and record user EmailHistory."""
    mock_groq = MagicMock()
    mock_groq.chat_completion.side_effect = [
        AICompletionResult(
            content='{"subject": "Leave Request", "body": "Dear Manager, requesting leave."}',
            model="openai/gpt-oss-20b",
            prompt_tokens=10,
            completion_tokens=20,
        ),
        AICompletionResult(
            content='{"subject": "Updated Subject", "body": "Polite rewrite."}',
            model="openai/gpt-oss-20b",
            prompt_tokens=10,
            completion_tokens=20,
        ),
        AICompletionResult(
            content='{"summary": "Summary text", "key_points": ["Point 1"], "action_items": ["Act 1"]}',
            model="openai/gpt-oss-20b",
            prompt_tokens=10,
            completion_tokens=20,
        ),
        AICompletionResult(
            content='{"improved_text": "Corrected email.", "changes_summary": ["Grammar fixed"]}',
            model="openai/gpt-oss-20b",
            prompt_tokens=10,
            completion_tokens=20,
        ),
    ]

    with _client_with_mock_groq(test_settings, db_session, mock_groq) as client:
        draft_id = client.post(
            "/api/v1/drafts", headers=auth_headers, json={"body": "Initial"}
        ).json()["id"]

        gen = client.post(
            "/api/v1/generate",
            headers=auth_headers,
            json={"prompt": "Request 2 days off", "tone": "formal", "draft_id": draft_id},
        )
        assert gen.status_code == 200
        assert gen.json()["subject"] == "Leave Request"
        assert gen.json()["draft_id"] == draft_id

        rew = client.post(
            "/api/v1/rewrite",
            headers=auth_headers,
            json={"email_text": "Give me time off", "tone": "polite"},
        )
        assert rew.status_code == 200
        assert rew.json()["body"] == "Polite rewrite."

        summ = client.post(
            "/api/v1/summarize",
            headers=auth_headers,
            json={"email_text": "Long email content here."},
        )
        assert summ.status_code == 200
        assert summ.json()["key_points"] == ["Point 1"]

        imp = client.post(
            "/api/v1/improve",
            headers=auth_headers,
            json={"email_text": "Me wants leave."},
        )
        assert imp.status_code == 200
        assert imp.json()["improved_text"] == "Corrected email."

        history_resp = client.get("/api/v1/history", headers=auth_headers)
        assert history_resp.status_code == 200
        assert history_resp.json()["count"] == 4


def test_ai_endpoints_validation_and_error_handling(
    test_settings: Settings, db_session: Session, auth_headers: Dict[str, str]
) -> None:
    """Verify 422 on blank input, 404 on missing draft, and 502 on Groq failure."""
    mock_groq = MagicMock()
    mock_groq.chat_completion.side_effect = ExternalServiceError(
        "AI service timed out. Please try again."
    )

    with _client_with_mock_groq(test_settings, db_session, mock_groq) as client:
        assert (
            client.post(
                "/api/v1/generate", headers=auth_headers, json={"prompt": "   "}
            ).status_code
            == 422
        )

        not_found = client.post(
            "/api/v1/summarize",
            headers=auth_headers,
            json={"email_text": "Valid email", "draft_id": 99999},
        )
        assert not_found.status_code == 404
        mock_groq.chat_completion.assert_not_called()

        failed = client.post(
            "/api/v1/improve",
            headers=auth_headers,
            json={"email_text": "Fix this sentence."},
        )
        assert failed.status_code == 502
        assert failed.json()["error_code"] == "EXTERNAL_SERVICE_ERROR"
        assert client.get("/api/v1/history", headers=auth_headers).json()["count"] == 0

        assert (
            client.post("/api/v1/generate", headers=auth_headers, json={}).status_code
            == 422
        )
        assert (
            client.post("/api/v1/rewrite", headers=auth_headers, json={}).status_code
            == 422
        )
        assert (
            client.post(
                "/api/v1/generate",
                headers=auth_headers,
                json={"prompt": "Hello", "draft_id": 0},
            ).status_code
            == 422
        )

    large_limit_settings = test_settings.model_copy(
        update={"max_request_size_bytes": 100_000}
    )
    with _client_with_mock_groq(large_limit_settings, db_session, mock_groq) as client:
        assert (
            client.post(
                "/api/v1/generate",
                headers=auth_headers,
                json={"prompt": "x" * 10_001},
            ).status_code
            == 422
        )
