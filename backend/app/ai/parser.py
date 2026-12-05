"""Structured response parsing and validation for LLM outputs."""

import json
import re
from typing import Any, Dict

from app.core.exceptions import ExternalServiceError
from app.core.logging import get_logger

logger = get_logger(__name__)

_CODE_FENCE_RE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE | re.DOTALL)


def parse_json_response(raw_text: str) -> Dict[str, Any]:
    """Parse a JSON object from raw LLM text, stripping optional markdown fences."""
    cleaned = _CODE_FENCE_RE.sub("", raw_text.strip()).strip()
    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        logger.warning("Failed to parse JSON from AI response: %s", exc.msg)
        raise ExternalServiceError("AI returned an invalid response format.") from exc

    if not isinstance(parsed, dict):
        logger.warning("AI response JSON was %s instead of object", type(parsed).__name__)
        raise ExternalServiceError("AI returned an unexpected response structure.")

    return parsed
