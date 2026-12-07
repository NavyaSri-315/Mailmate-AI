"""Centralized supported language configuration and lightweight detection."""

from dataclasses import dataclass
import re
from typing import Dict, Optional, Set, Tuple

DEFAULT_LANGUAGE = "English"

SUPPORTED_LANGUAGES: Tuple[str, ...] = (
    "English",
    "Hindi",
    "Telugu",
    "Spanish",
    "French",
    "German",
)

_LANGUAGE_MAP: Dict[str, str] = {lang.lower(): lang for lang in SUPPORTED_LANGUAGES}

_DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")
_TELUGU_RE = re.compile(r"[\u0C00-\u0C7F]")
_LATIN_WORD_RE = re.compile(r"[a-zA-ZÀ-ÿ]+")

_LATIN_STOPWORDS: Dict[str, Set[str]] = {
    "English": {
        "the", "and", "is", "are", "was", "for", "with", "please", "thank",
        "thanks", "regards", "hello", "dear", "meeting", "tomorrow", "have",
    },
    "Spanish": {
        "el", "la", "los", "las", "de", "que", "para", "con", "por", "gracias",
        "saludos", "hola", "estimado", "estimada", "reunión", "mañana", "favor",
    },
    "French": {
        "le", "la", "les", "des", "est", "pour", "avec", "merci", "bonjour",
        "cordialement", "madame", "monsieur", "demain", "nous", "vous", "dans",
    },
    "German": {
        "der", "die", "das", "und", "ist", "für", "mit", "bitte", "danke",
        "grüße", "hallo", "sehr", "geehrte", "morgen", "wir", "sie",
    },
}


@dataclass(frozen=True)
class LanguageDetectionResult:
    """Lightweight language detection outcome for Improve operations."""

    primary_language: Optional[str]
    is_mixed: bool = False
    is_uncertain: bool = False


def validate_language(value: str) -> str:
    """Validate and normalize a requested output language."""
    cleaned = value.strip().lower()
    canonical = _LANGUAGE_MAP.get(cleaned)
    if canonical is None:
        supported = ", ".join(SUPPORTED_LANGUAGES)
        raise ValueError(
            f"Unsupported language '{value}'. Supported languages: {supported}."
        )
    return canonical


def detect_email_language(text: str) -> LanguageDetectionResult:
    """Detect script/language heuristically without external API dependencies."""
    devanagari_count = len(_DEVANAGARI_RE.findall(text))
    telugu_count = len(_TELUGU_RE.findall(text))
    latin_words = [w.lower() for w in _LATIN_WORD_RE.findall(text)]

    active_scripts = []
    if devanagari_count >= 2:
        active_scripts.append(("Hindi", devanagari_count))
    if telugu_count >= 2:
        active_scripts.append(("Telugu", telugu_count))

    latin_scores: Dict[str, int] = {}
    if latin_words:
        word_set = set(latin_words)
        for lang, stops in _LATIN_STOPWORDS.items():
            score = sum(1 for w in latin_words if w in stops)
            # Small bonus for characteristic diacritics
            if lang == "Spanish" and any(ch in text.lower() for ch in "ñ¿¡"):
                score += 2
            elif lang == "French" and any(ch in text.lower() for ch in "àâçêèéîïôùûœ"):
                score += 2
            elif lang == "German" and any(ch in text.lower() for ch in "äöüß"):
                score += 2
            if score > 0 and (score >= 2 or len(word_set) <= 6):
                latin_scores[lang] = score

    # Check for mixed script + Latin content
    if active_scripts and len(latin_words) >= 3:
        primary = max(active_scripts, key=lambda item: item[1])[0]
        return LanguageDetectionResult(primary_language=primary, is_mixed=True)

    if len(active_scripts) > 1:
        primary = max(active_scripts, key=lambda item: item[1])[0]
        return LanguageDetectionResult(primary_language=primary, is_mixed=True)

    if len(active_scripts) == 1:
        return LanguageDetectionResult(primary_language=active_scripts[0][0])

    if not latin_scores:
        return LanguageDetectionResult(primary_language=None, is_uncertain=True)

    ranked = sorted(latin_scores.items(), key=lambda item: item[1], reverse=True)
    top_lang, top_score = ranked[0]

    if len(ranked) > 1 and ranked[1][1] >= 2 and ranked[1][1] >= top_score - 1:
        return LanguageDetectionResult(primary_language=top_lang, is_mixed=True)

    if top_score < 2 and len(latin_words) > 4:
        return LanguageDetectionResult(primary_language=None, is_uncertain=True)

    return LanguageDetectionResult(primary_language=top_lang)
