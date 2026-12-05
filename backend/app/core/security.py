"""Security middleware and CORS configuration."""

from fastapi import FastAPI, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.config import Settings
from app.schemas.common import ErrorResponse


class _BodyTooLargeError(Exception):
    """Internal signal raised when a streamed request body exceeds the limit."""


class RequestSizeLimitMiddleware:
    """ASGI middleware enforcing a maximum request body size in bytes.

    Checks Content-Length when present and also counts streamed body chunks
    for requests without Content-Length (e.g., chunked transfer encoding).
    """

    def __init__(self, app: ASGIApp, max_size_bytes: int) -> None:
        self.app = app
        self.max_size_bytes = max_size_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers = {
            k.decode("latin-1").lower(): v.decode("latin-1")
            for k, v in scope.get("headers", [])
        }
        content_length = headers.get("content-length")
        if content_length is not None:
            try:
                length = int(content_length)
            except ValueError:
                await self._send_error(
                    scope,
                    receive,
                    send,
                    status_code=status.HTTP_400_BAD_REQUEST,
                    error_code="BAD_REQUEST",
                    message="Invalid Content-Length header.",
                )
                return

            if length < 0:
                await self._send_error(
                    scope,
                    receive,
                    send,
                    status_code=status.HTTP_400_BAD_REQUEST,
                    error_code="BAD_REQUEST",
                    message="Invalid Content-Length header.",
                )
                return

            if length > self.max_size_bytes:
                await self._send_payload_too_large(scope, receive, send)
                return

        bytes_received = 0
        response_started = False

        async def size_checked_receive() -> Message:
            nonlocal bytes_received
            message = await receive()
            if message["type"] == "http.request":
                bytes_received += len(message.get("body", b""))
                if bytes_received > self.max_size_bytes:
                    raise _BodyTooLargeError()
            return message

        async def tracked_send(message: Message) -> None:
            nonlocal response_started
            if message["type"] == "http.response.start":
                response_started = True
            await send(message)

        try:
            await self.app(scope, size_checked_receive, tracked_send)
        except _BodyTooLargeError:
            if not response_started:
                await self._send_payload_too_large(scope, receive, send)

    async def _send_payload_too_large(
        self, scope: Scope, receive: Receive, send: Send
    ) -> None:
        await self._send_error(
            scope,
            receive,
            send,
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            error_code="PAYLOAD_TOO_LARGE",
            message=(
                f"Request body exceeds maximum allowed size of "
                f"{self.max_size_bytes} bytes."
            ),
        )

    @staticmethod
    async def _send_error(
        scope: Scope,
        receive: Receive,
        send: Send,
        *,
        status_code: int,
        error_code: str,
        message: str,
    ) -> None:
        payload = ErrorResponse(error_code=error_code, message=message)
        response = JSONResponse(
            status_code=status_code, content=payload.model_dump()
        )
        await response(scope, receive, send)


def configure_security(app: FastAPI, settings: Settings) -> None:
    """Register CORS and request size limit middleware on the FastAPI app."""
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(
        RequestSizeLimitMiddleware,
        max_size_bytes=settings.max_request_size_bytes,
    )
