"""Unit, service, and API tests for single-output template-based email generation."""

import json
from typing import Dict
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.ai.client import AICompletionResult
from app.ai.prompts import build_template_generate_prompt
from app.api.deps import get_groq_client
from app.core.auth import create_access_token, hash_password
from app.core.config import Settings
from app.db.session import get_db
from app.main import create_app
from app.repositories.user_repository import UserRepository
from app.schemas.email_ai import TemplateGenerateEmailRequest


def _client_with_mock_groq(
    test_settings: Settings, db_session: Session, mock_groq: MagicMock
) -> TestClient:
    app = create_app(settings=test_settings)
    app.dependency_overrides[get_db] = lambda: db_session
    app.dependency_overrides[get_groq_client] = lambda: mock_groq
    return TestClient(app)


def test_build_template_generate_prompt() -> None:
    """Template prompt builder requests exactly one email and enforces non-invention rules."""
    pair = build_template_generate_prompt(
        template_name="Leave Request",
        template_purpose="Request leave of absence and seek approval.",
        template_subject="Leave Request - [Duration]",
        template_body="Respected Sir/Madam,\n\nI request leave for [Duration].",
        user_context="Need 3 days leave for sister's wedding. Address to CSE HOD.",
        tone="formal",
        language="Hindi",
        length="Small",
    )
    assert "EXACTLY ONE personalized email" in pair.system_prompt
    assert "Do not return an array or multiple alternatives" in pair.system_prompt
    assert "Never invent dates, durations" in pair.system_prompt
    assert "Respected Sir/Madam" in pair.system_prompt
    assert "exclusively in Hindi" in pair.system_prompt
    assert "Length requirement (Small)" in pair.system_prompt
    assert "Template Name: Leave Request" in pair.user_prompt
    assert "CSE HOD" in pair.user_prompt


def test_template_generate_schema_validation() -> None:
    """TemplateGenerateEmailRequest rejects blank fields and invalid language or length."""
    with pytest.raises(ValidationError):
        TemplateGenerateEmailRequest(
            template_name="Leave Request",
            template_purpose="Purpose",
            template_subject="Subject",
            template_body="Body",
            user_context="   ",
        )

    with pytest.raises(ValidationError):
        TemplateGenerateEmailRequest(
            template_name="Leave Request",
            template_purpose="Purpose",
            template_subject="Subject",
            template_body="Body",
            user_context="Need leave",
            language="Klingon",
        )

    with pytest.raises(ValidationError):
        TemplateGenerateEmailRequest(
            template_name="Leave Request",
            template_purpose="Purpose",
            template_subject="Subject",
            template_body="Body",
            user_context="Need leave",
            length="Huge",
        )


def test_template_generate_api_single_output_history_and_isolation(
    test_settings: Settings, db_session: Session, auth_headers: Dict[str, str]
) -> None:
    """POST /api/v1/generate/template returns 1 email, records history, and isolates users."""
    mock_groq = MagicMock()
    mock_groq.chat_completion.return_value = AICompletionResult(
        content='{"subject": "Leave Request for 3 Days", "body": "Respected Sir/Madam,\\n\\nI request 3 days leave for my sister\'s wedding."}',
        model="openai/gpt-oss-20b",
        prompt_tokens=25,
        completion_tokens=40,
    )

    with _client_with_mock_groq(test_settings, db_session, mock_groq) as client:
        # Unauthenticated rejected
        unauth = client.post(
            "/api/v1/generate/template",
            json={
                "template_name": "Leave Request",
                "template_purpose": "Request leave",
                "template_subject": "Leave Request",
                "template_body": "Body",
                "user_context": "Need 3 days leave",
            },
        )
        assert unauth.status_code == 401

        # Authenticated single-output generation
        resp = client.post(
            "/api/v1/generate/template",
            headers=auth_headers,
            json={
                "template_name": "Leave Request",
                "template_purpose": "Request leave",
                "template_subject": "Leave Request - [Duration]",
                "template_body": "Respected Sir/Madam,\n\nI request leave.",
                "user_context": "Need 3 days leave for sister's wedding.",
                "tone": "formal",
                "language": "English",
                "length": "Medium",
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["subject"] == "Leave Request for 3 Days"
        assert "sister's wedding" in data["body"]
        assert data["template_name"] == "Leave Request"
        assert "alternatives" not in data

        # History records only the single final output
        hist = client.get("/api/v1/history", headers=auth_headers)
        assert hist.status_code == 200
        assert hist.json()["count"] == 1
        item = hist.json()["items"][0]
        parsed_out = json.loads(item["output_text"])
        assert parsed_out == {
            "subject": "Leave Request for 3 Days",
            "body": "Respected Sir/Madam,\n\nI request 3 days leave for my sister's wedding.",
        }
        assert "Leave Request" in item["metadata_json"]

        # Save as Draft saves the single email
        draft_resp = client.post(
            "/api/v1/drafts",
            headers=auth_headers,
            json={
                "title": data["subject"],
                "subject": data["subject"],
                "body": data["body"],
                "tone": "formal",
                "status": "draft",
            },
        )
        assert draft_resp.status_code == 201
        assert draft_resp.json()["subject"] == "Leave Request for 3 Days"

        # Another user cannot see this history or draft
        other_user = UserRepository(db_session).create(
            email="other-template-user@example.com",
            full_name="Other User",
            hashed_password=hash_password("StrongPass123!"),
        )
        db_session.commit()
        other_token = create_access_token(
            subject=str(other_user.id), settings=test_settings
        )
        other_headers = {"Authorization": f"Bearer {other_token}"}

        assert client.get("/api/v1/history", headers=other_headers).json()["count"] == 0
        assert client.get("/api/v1/drafts", headers=other_headers).json()["items"] == []
