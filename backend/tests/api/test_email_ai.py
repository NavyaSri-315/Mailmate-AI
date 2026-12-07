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
    """Generate, Summarize, and Improve endpoints return 200 and record user EmailHistory."""
    mock_groq = MagicMock()
    mock_groq.chat_completion.side_effect = [
        AICompletionResult(
            content='{"alternatives": [{"subject": "Leave Request", "body": "Dear Manager, requesting leave."}, {"subject": "Time Off Request", "body": "Hi, I would like to request 2 days off."}]}',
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
        assert len(gen.json()["alternatives"]) == 2
        assert gen.json()["alternatives"][0]["subject"] == "Leave Request"
        assert gen.json()["draft_id"] == draft_id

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
        assert history_resp.json()["count"] == 3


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
            client.post("/api/v1/summarize", headers=auth_headers, json={}).status_code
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

        # Invalid language selection -> 422
        assert (
            client.post(
                "/api/v1/generate",
                headers=auth_headers,
                json={"prompt": "Hello", "language": "InvalidLang"},
            ).status_code
            == 422
        )
        assert (
            client.post(
                "/api/v1/summarize",
                headers=auth_headers,
                json={"email_text": "Hello", "language": "InvalidLang"},
            ).status_code
            == 422
        )

        # Invalid length / detail selection -> 422
        assert (
            client.post(
                "/api/v1/generate",
                headers=auth_headers,
                json={"prompt": "Hello", "length": "Giant"},
            ).status_code
            == 422
        )
        assert (
            client.post(
                "/api/v1/summarize",
                headers=auth_headers,
                json={"email_text": "Hello", "detail": "Ultra"},
            ).status_code
            == 422
        )

        # Empty modification instructions on regenerate -> 422
        assert (
            client.post(
                "/api/v1/generate/regenerate",
                headers=auth_headers,
                json={
                    "original_prompt": "Hello",
                    "selected_subject": "Subj",
                    "selected_body": "Body",
                    "modification_instructions": "   ",
                },
            ).status_code
            == 422
        )


def test_generate_select_regenerate_and_save_draft_api_flow(
    test_settings: Settings, db_session: Session, auth_headers: Dict[str, str]
) -> None:
    """Full API flow: generate 2 options -> select -> regenerate -> save draft (1 history row)."""
    mock_groq = MagicMock()
    mock_groq.chat_completion.side_effect = [
        AICompletionResult(
            content='{"alternatives": [{"subject": "Subj A", "body": "Body A"}, {"subject": "Subj B", "body": "Body B"}]}',
            model="openai/gpt-oss-20b",
            prompt_tokens=10,
            completion_tokens=20,
        ),
        AICompletionResult(
            content='{"subject": "Subj B Refined", "body": "Body B Refined"}',
            model="openai/gpt-oss-20b",
            prompt_tokens=12,
            completion_tokens=18,
        ),
    ]

    with _client_with_mock_groq(test_settings, db_session, mock_groq) as client:
        gen = client.post(
            "/api/v1/generate",
            headers=auth_headers,
            json={"prompt": "Follow up", "tone": "polite", "language": "Spanish", "length": "Small"},
        )
        assert gen.status_code == 200
        gen_data = gen.json()
        assert len(gen_data["alternatives"]) == 2
        history_id = gen_data["history_id"]

        sel = client.post(
            "/api/v1/generate/select",
            headers=auth_headers,
            json={
                "history_id": history_id,
                "subject": gen_data["alternatives"][1]["subject"],
                "body": gen_data["alternatives"][1]["body"],
            },
        )
        assert sel.status_code == 200

        # Reopening History immediately after selection returns only the selected alternative
        hist_after_select = client.get("/api/v1/history", headers=auth_headers)
        assert hist_after_select.status_code == 200
        assert hist_after_select.json()["count"] == 1
        saved_output = hist_after_select.json()["items"][0]["output_text"]
        assert "Subj B" in saved_output
        assert "Body B" in saved_output
        assert "Subj A" not in saved_output
        assert "Body A" not in saved_output

        reg = client.post(
            "/api/v1/generate/regenerate",
            headers=auth_headers,
            json={
                "history_id": history_id,
                "original_prompt": "Follow up",
                "selected_subject": "Subj B",
                "selected_body": "Body B",
                "modification_instructions": "Make it warmer",
                "tone": "polite",
                "language": "Spanish",
                "length": "Small",
            },
        )
        assert reg.status_code == 200
        assert reg.json()["subject"] == "Subj B Refined"
        assert reg.json()["history_id"] == history_id

        # Still only 1 history entry
        hist = client.get("/api/v1/history", headers=auth_headers).json()
        assert hist["count"] == 1
        assert "Subj B Refined" in hist["items"][0]["output_text"]

        # Save final email as draft
        saved = client.post(
            "/api/v1/drafts",
            headers=auth_headers,
            json={
                "title": reg.json()["subject"],
                "subject": reg.json()["subject"],
                "body": reg.json()["body"],
                "status": "draft",
            },
        )
        assert saved.status_code == 201
        assert saved.json()["subject"] == "Subj B Refined"
