"""API integration tests for authentication, JWT validation, and user data isolation."""

from datetime import timedelta
from unittest.mock import MagicMock

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.ai.client import AICompletionResult
from app.api.deps import get_groq_client
from app.core.auth import create_access_token
from app.core.config import Settings
from app.db.session import get_db
from app.main import create_app


def _register_and_headers(
    client: TestClient, email: str, password: str = "StrongPass123!", full_name: str = "User"
) -> tuple[dict, dict[str, str]]:
    resp = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "full_name": full_name},
    )
    assert resp.status_code == 201
    data = resp.json()
    return data, {"Authorization": f"Bearer {data['access_token']}"}


def test_register_normalizes_email_and_rejects_duplicate(client: TestClient) -> None:
    """Registration normalizes email, hides password hash, and rejects duplicates."""
    data, headers = _register_and_headers(client, "  Alice@Example.COM ", full_name="Alice")
    assert data["user"]["email"] == "alice@example.com"
    assert "hashed_password" not in data["user"]
    assert "password" not in data["user"]
    assert data["token_type"] == "bearer"

    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "alice@example.com"

    dup = client.post(
        "/api/v1/auth/register",
        json={"email": "alice@example.com", "password": "AnotherPass123!"},
    )
    assert dup.status_code == 409
    assert dup.json()["error_code"] == "CONFLICT"


def test_login_success_and_wrong_password(client: TestClient) -> None:
    """Login succeeds with valid credentials and returns 401 on wrong password."""
    _register_and_headers(client, "bob@example.com", "CorrectPass123!")

    ok = client.post(
        "/api/v1/auth/login",
        json={"email": "BOB@example.com", "password": "CorrectPass123!"},
    )
    assert ok.status_code == 200
    assert ok.json()["user"]["email"] == "bob@example.com"
    assert ok.json()["access_token"]

    bad_pw = client.post(
        "/api/v1/auth/login",
        json={"email": "bob@example.com", "password": "WrongPassword"},
    )
    assert bad_pw.status_code == 401
    assert bad_pw.json()["error_code"] == "UNAUTHORIZED"

    unknown = client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@example.com", "password": "WrongPassword"},
    )
    assert unknown.status_code == 401


def test_invalid_expired_and_missing_tokens_return_401(
    client: TestClient, test_settings: Settings
) -> None:
    """Missing, malformed, and expired tokens must return 401 Unauthorized."""
    data, _ = _register_and_headers(client, "carol@example.com")
    user_id = str(data["user"]["id"])

    # Missing token on /auth/me and protected routes
    for method, path in [
        ("GET", "/api/v1/auth/me"),
        ("GET", "/api/v1/drafts"),
        ("POST", "/api/v1/drafts"),
        ("GET", "/api/v1/history"),
        ("DELETE", "/api/v1/history/1"),
        ("POST", "/api/v1/generate"),
        ("POST", "/api/v1/summarize"),
        ("POST", "/api/v1/improve"),
    ]:
        resp = client.request(method, path)
        assert resp.status_code == 401, f"Expected 401 for {method} {path}"

    # Invalid token
    bad = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer not.a.valid.jwt"},
    )
    assert bad.status_code == 401

    # Expired token
    expired_token = create_access_token(
        subject=user_id,
        settings=test_settings,
        expires_delta=timedelta(minutes=-5),
    )
    exp_resp = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert exp_resp.status_code == 401


def test_cross_user_data_isolation_for_drafts_history_and_ai(
    test_settings: Settings, db_session: Session
) -> None:
    """User A's drafts, history, and AI draft associations are strictly isolated from User B."""
    mock_groq = MagicMock()
    mock_groq.chat_completion.return_value = AICompletionResult(
        content='{"alternatives": [{"subject": "Private 1", "body": "User A secret email 1"}, {"subject": "Private 2", "body": "User A secret email 2"}]}',
        model="openai/gpt-oss-20b",
        prompt_tokens=10,
        completion_tokens=15,
    )

    app = create_app(settings=test_settings)
    app.dependency_overrides[get_db] = lambda: db_session
    app.dependency_overrides[get_groq_client] = lambda: mock_groq

    with TestClient(app) as client:
        user_a, headers_a = _register_and_headers(client, "usera@example.com")
        user_b, headers_b = _register_and_headers(client, "userb@example.com")
        assert user_a["user"]["id"] != user_b["user"]["id"]

        # User A creates a draft and runs an AI operation linked to it
        draft_a = client.post(
            "/api/v1/drafts",
            headers=headers_a,
            json={"subject": "User A Secret", "body": "Confidential body"},
        ).json()
        draft_a_id = draft_a["id"]

        ai_a = client.post(
            "/api/v1/generate",
            headers=headers_a,
            json={"prompt": "Write private email", "draft_id": draft_a_id},
        )
        assert ai_a.status_code == 200

        # User B sees 0 drafts and 0 history
        assert client.get("/api/v1/drafts", headers=headers_b).json()["count"] == 0
        assert client.get("/api/v1/history", headers=headers_b).json()["count"] == 0
        assert (
            client.get(
                f"/api/v1/history?draft_id={draft_a_id}", headers=headers_b
            ).json()["count"]
            == 0
        )

        # User B cannot read, update, or delete User A's draft (404 without leaking existence)
        assert (
            client.get(f"/api/v1/drafts/{draft_a_id}", headers=headers_b).status_code
            == 404
        )
        assert (
            client.patch(
                f"/api/v1/drafts/{draft_a_id}",
                headers=headers_b,
                json={"body": "Hacked"},
            ).status_code
            == 404
        )
        assert (
            client.delete(f"/api/v1/drafts/{draft_a_id}", headers=headers_b).status_code
            == 404
        )

        # User B cannot associate AI operations with User A's draft_id
        mock_groq.chat_completion.reset_mock()
        cross_ai = client.post(
            "/api/v1/generate",
            headers=headers_b,
            json={"prompt": "Hijack draft", "draft_id": draft_a_id},
        )
        assert cross_ai.status_code == 404
        mock_groq.chat_completion.assert_not_called()

        # User B cannot delete User A's history entry (404)
        hist_a_id = client.get("/api/v1/history", headers=headers_a).json()["items"][0]["id"]
        assert (
            client.delete(f"/api/v1/history/{hist_a_id}", headers=headers_b).status_code
            == 404
        )

        # User A's draft and history remain intact
        still_a = client.get(f"/api/v1/drafts/{draft_a_id}", headers=headers_a)
        assert still_a.status_code == 200
        assert still_a.json()["body"] == "Confidential body"
        assert client.get("/api/v1/history", headers=headers_a).json()["count"] == 1
