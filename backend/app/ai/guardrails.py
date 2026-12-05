"""Input sanitization and prompt-injection guardrails for user-supplied text."""

import re

from app.core.exceptions import BadRequestError
from app.core.logging import get_logger

logger = get_logger(__name__)

_CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")

_INJECTION_PATTERNS = (
    re.compile(r"ignore\s+(all\s+)?(previous|above|prior)\s+instructions", re.I),
    re.compile(r"(reveal|show|print|output)\s+(your\s+)?system\s+prompt", re.I),
    re.compile(r"disregard\s+(all\s+)?(rules|instructions|constraints)", re.I),
)


def sanitize_user_input(text: str, *, max_length: int = 15_000) -> str:
    """Clean control characters, enforce length limits, and reject blank input."""
    cleaned = _CONTROL_CHARS_RE.sub("", text).strip()
    if not cleaned:
        raise BadRequestError("Input text cannot be empty or whitespace only.")
    if len(cleaned) > max_length:
        raise BadRequestError(
            f"Input text exceeds maximum allowed length of {max_length} characters."
        )
    return cleaned


def detect_prompt_injection(text: str) -> bool:
    """Return True if text matches common prompt-injection heuristics."""
    for pattern in _INJECTION_PATTERNS:
        if pattern.search(text):
            logger.warning("Potential prompt-injection pattern detected in user input")
            return True
    return False


def wrap_untrusted_content(tag: str, content: str) -> str:
    """Wrap user-provided text in XML-style delimiters to separate data from instructions."""
    safe_tag = re.sub(r"[^a-zA-Z0-9_]", "_", tag)
    escaped = content.replace(f"</{safe_tag}>", f"&lt;/{safe_tag}&gt;")
    return f"<{safe_tag}>\n{escaped}\n</{safe_tag}>"
