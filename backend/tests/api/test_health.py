"""Tests for the health endpoint, security middleware, and error handlers."""

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.exceptions import NotFoundError
from app.main import create_app


def test_health_check_returns_healthy_status(client: TestClient) -> None:
    """GET /api/v1/health should return 200 and expected metadata."""
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    data = response.json()
    assert data == {
        "status": "healthy",
        "app_name": "Mailmate-AI",
        "environment": "testing",
        "version": "0.1.0",
    }


def test_request_size_limit_rejects_oversized_payload(
    test_settings: Settings,
) -> None:
    """Requests exceeding max_request_size_bytes should return 413."""
    app = create_app(settings=test_settings)

    @app.post("/api/v1/echo-test")
    def echo_test() -> dict[str, str]:
        return {"ok": "true"}

    with TestClient(app) as local_client:
        oversized_body = "x" * (test_settings.max_request_size_bytes + 1)
        response = local_client.post(
            "/api/v1/echo-test",
            content=oversized_body,
            headers={"Content-Type": "text/plain"},
        )

    assert response.status_code == 413
    data = response.json()
    assert data["error_code"] == "PAYLOAD_TOO_LARGE"
    assert "exceeds maximum allowed size" in data["message"]


def test_app_exception_handler_returns_uniform_error_response(
    test_settings: Settings,
) -> None:
    """Custom AppException subclasses should serialize to ErrorResponse."""
    app = create_app(settings=test_settings)

    @app.get("/api/v1/missing-item")
    def raise_not_found() -> None:
        raise NotFoundError("Draft not found.")

    with TestClient(app) as local_client:
        response = local_client.get("/api/v1/missing-item")

    assert response.status_code == 404
    assert response.json() == {
        "error_code": "NOT_FOUND",
        "message": "Draft not found.",
        "details": None,
    }


def test_cors_headers_present_for_allowed_origin(client: TestClient) -> None:
    """Requests from configured CORS origins should receive allow-origin headers."""
    response = client.get(
        "/api/v1/health",
        headers={"Origin": "http://localhost:5173"},
    )

    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_request_size_limit_rejects_chunked_payload_without_content_length(
    test_settings: Settings,
) -> None:
    """Requests without Content-Length exceeding limit must still return 413."""
    from fastapi import Request

    app = create_app(settings=test_settings)

    @app.post("/api/v1/stream-test")
    async def stream_test(request: Request) -> dict[str, str]:
        await request.body()
        return {"ok": "true"}

    def oversized_chunks():
        yield b"a" * 600
        yield b"b" * 600

    with TestClient(app) as local_client:
        response = local_client.post(
            "/api/v1/stream-test",
            content=oversized_chunks(),
        )

    assert response.status_code == 413
    assert response.json()["error_code"] == "PAYLOAD_TOO_LARGE"


def test_request_size_limit_rejects_invalid_and_negative_content_length(
    test_settings: Settings,
) -> None:
    """Non-numeric or negative Content-Length headers must return 400."""
    app = create_app(settings=test_settings)

    @app.post("/api/v1/len-test")
    def len_test() -> dict[str, str]:
        return {"ok": "true"}

    with TestClient(app) as local_client:
        for bad_len in ("abc", "-10"):
            response = local_client.post(
                "/api/v1/len-test",
                content=b"hi",
                headers={"Content-Length": bad_len},
            )
            assert response.status_code == 400
            assert response.json()["error_code"] == "BAD_REQUEST"


def test_unhandled_exception_does_not_leak_internal_details(
    test_settings: Settings,
) -> None:
    """Unhandled 500 errors must return a generic message without leaking secrets."""
    app = create_app(settings=test_settings)

    @app.get("/api/v1/crash-test")
    def crash_test() -> None:
        raise RuntimeError("DB password=supersecret leaked")

    with TestClient(app, raise_server_exceptions=False) as local_client:
        response = local_client.get("/api/v1/crash-test")

    assert response.status_code == 500
    body = response.json()
    assert body["error_code"] == "INTERNAL_ERROR"
    assert "supersecret" not in body["message"]
    assert body["message"] == "An unexpected internal error occurred."
