"""Reusable Groq Cloud API client wrapper with timeout, retry, and error mapping."""

from dataclasses import dataclass
from typing import Any, Optional

from groq import (
    APIConnectionError,
    APIStatusError,
    APITimeoutError,
    AuthenticationError,
    Groq,
    RateLimitError,
)

from app.core.config import Settings
from app.core.exceptions import ExternalServiceError
from app.core.logging import get_logger

logger = get_logger(__name__)


@dataclass(frozen=True)
class AICompletionResult:
    """Normalized result returned by GroqClient.chat_completion."""

    content: str
    model: str
    prompt_tokens: int
    completion_tokens: int


class GroqClient:
    """Wrapper around the Groq Python SDK with safe error handling and logging."""

    def __init__(
        self,
        settings: Settings,
        sdk_client: Optional[Any] = None,
    ) -> None:
        self.settings = settings
        self._sdk_client = sdk_client

    def _get_client(self) -> Any:
        """Return an injected or lazily constructed Groq SDK client."""
        if self._sdk_client is not None:
            return self._sdk_client

        secret_key = self.settings.groq_api_key
        api_key = secret_key.get_secret_value().strip() if secret_key else ""
        if not api_key:
            logger.error("Groq API key is not configured")
            raise ExternalServiceError("AI service is not configured.")

        self._sdk_client = Groq(
            api_key=api_key,
            timeout=self.settings.groq_timeout_seconds,
            max_retries=self.settings.groq_max_retries,
        )
        return self._sdk_client

    def chat_completion(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        model: Optional[str] = None,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        json_mode: bool = False,
    ) -> AICompletionResult:
        """Execute a chat completion request against Groq Cloud."""
        client = self._get_client()
        target_model = model or self.settings.groq_model
        target_temp = (
            self.settings.groq_temperature if temperature is None else temperature
        )
        target_max_tokens = (
            self.settings.groq_max_tokens if max_tokens is None else max_tokens
        )

        request_kwargs: dict[str, Any] = {
            "model": target_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": target_temp,
            "max_tokens": target_max_tokens,
        }
        if json_mode:
            request_kwargs["response_format"] = {"type": "json_object"}

        try:
            response = self._create_completion(client, request_kwargs, target_model)
        except APIStatusError as exc:
            if json_mode and exc.status_code == 400:
                logger.warning(
                    "Groq API returned HTTP 400 in json_mode (model=%s); retrying without response_format",
                    target_model,
                )
                fallback_kwargs = {
                    k: v for k, v in request_kwargs.items() if k != "response_format"
                }
                if fallback_kwargs.get("max_tokens", 0) < 2048:
                    fallback_kwargs["max_tokens"] = 2048
                try:
                    response = self._create_completion(
                        client, fallback_kwargs, target_model
                    )
                except APIStatusError as retry_exc:
                    logger.error(
                        "Groq API fallback returned HTTP %s (model=%s): %s",
                        retry_exc.status_code,
                        target_model,
                        getattr(retry_exc, "message", str(retry_exc)),
                    )
                    raise ExternalServiceError(
                        "AI service returned an error response."
                    ) from retry_exc
            else:
                logger.error(
                    "Groq API returned HTTP %s (model=%s): %s",
                    exc.status_code,
                    target_model,
                    getattr(exc, "message", str(exc)),
                )
                raise ExternalServiceError(
                    "AI service returned an error response."
                ) from exc

        choices = getattr(response, "choices", None) or []
        content = (
            getattr(getattr(choices[0], "message", None), "content", None)
            if choices
            else None
        )
        if not content or not content.strip():
            logger.warning("Groq API returned empty completion (model=%s)", target_model)
            raise ExternalServiceError("AI service returned an empty response.")

        usage = getattr(response, "usage", None)
        return AICompletionResult(
            content=content.strip(),
            model=getattr(response, "model", target_model) or target_model,
            prompt_tokens=int(getattr(usage, "prompt_tokens", 0) or 0),
            completion_tokens=int(getattr(usage, "completion_tokens", 0) or 0),
        )

    @staticmethod
    def _create_completion(
        client: Any, request_kwargs: dict[str, Any], target_model: str
    ) -> Any:
        """Invoke Groq SDK and map non-status transport/auth errors to ExternalServiceError."""
        try:
            return client.chat.completions.create(**request_kwargs)
        except APITimeoutError as exc:
            logger.warning("Groq API request timed out (model=%s)", target_model)
            raise ExternalServiceError(
                "AI service timed out. Please try again."
            ) from exc
        except RateLimitError as exc:
            logger.warning("Groq API rate limit reached (model=%s)", target_model)
            raise ExternalServiceError(
                "AI service rate limit reached. Please try again shortly."
            ) from exc
        except AuthenticationError as exc:
            logger.error("Groq API authentication failed")
            raise ExternalServiceError(
                "AI service authentication failed."
            ) from exc
        except APIConnectionError as exc:
            logger.warning("Failed to connect to Groq API (model=%s)", target_model)
            raise ExternalServiceError(
                "Unable to reach AI service. Please try again later."
            ) from exc
        except APIStatusError:
            raise
        except Exception as exc:
            logger.exception("Unexpected error during Groq API call")
            raise ExternalServiceError(
                "An unexpected error occurred while contacting AI service."
            ) from exc
