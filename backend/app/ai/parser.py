"""Structured response parsing and validation for LLM outputs."""

import json
import re
from typing import Any, Dict

from app.core.exceptions import ExternalServiceError
from app.core.logging import get_logger

logger = get_logger(__name__)

_FENCE_BLOCK_RE = re.compile(
    r"```(?:json)?\s*([\s\S]*?)\s*```", re.IGNORECASE
)
_EDGE_FENCE_RE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE | re.DOTALL)


def _decode_first_json_value(text: str) -> Any:
    """Try strict json.loads, then scan for the first valid JSON object/value."""
    try:
        return json.loads(text, strict=False)
    except json.JSONDecodeError:
        pass

    decoder = json.JSONDecoder(strict=False)
    for idx, ch in enumerate(text):
        if ch in "{[":
            try:
                value, _ = decoder.raw_decode(text, idx)
                return value
            except json.JSONDecodeError:
                continue
    raise json.JSONDecodeError("No valid JSON object found", text, 0)


def parse_json_response(raw_text: str) -> Dict[str, Any]:
    """Parse a JSON object from raw LLM text, stripping optional fences/prose."""
    stripped = (raw_text or "").strip()
    fence_match = _FENCE_BLOCK_RE.search(stripped)
    candidate = fence_match.group(1).strip() if fence_match else _EDGE_FENCE_RE.sub("", stripped).strip()

    try:
        parsed = _decode_first_json_value(candidate)
    except json.JSONDecodeError as exc:
        logger.warning("Failed to parse JSON from AI response: %s", exc.msg)
        raise ExternalServiceError("AI returned an invalid response format.") from exc

    if not isinstance(parsed, dict):
        logger.warning("AI response JSON was %s instead of object", type(parsed).__name__)
        raise ExternalServiceError("AI returned an unexpected response structure.")

    return parsed
