"""Centralized application configuration loaded from environment variables."""

from functools import lru_cache
import json
import secrets
from typing import Any, List, Optional

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEV_FALLBACK_JWT_SECRET = secrets.token_urlsafe(32)


class Settings(BaseSettings):
    """Typed application settings with safe defaults for local development."""

    app_name: str = "Mailmate-AI"
    app_version: str = "0.1.0"
    app_env: str = "development"
    debug: bool = False
    log_level: str = "INFO"

    api_v1_prefix: str = "/api/v1"
    cors_origins: List[str] = Field(
        default_factory=lambda: ["http://localhost:5173", "http://127.0.0.1:5173"]
    )
    max_request_size_bytes: int = 1_048_576  # 1 MB default limit

    database_url: str = "sqlite:///./mailmate.db"

    # Groq Cloud AI Configuration
    groq_api_key: Optional[SecretStr] = None
    groq_model: str = "llama-3.3-70b-versatile"
    groq_timeout_seconds: float = Field(default=30.0, gt=0.0, le=120.0)
    groq_max_retries: int = Field(default=2, ge=0, le=5)
    groq_temperature: float = Field(default=0.3, ge=0.0, le=2.0)
    groq_max_tokens: int = Field(default=1024, ge=64, le=8192)

    # Authentication & JWT
    jwt_secret_key: Optional[SecretStr] = None
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = Field(default=60, ge=1, le=10_080)

    def get_jwt_secret(self) -> str:
        """Return configured JWT secret or fail fast in production if missing."""
        if self.jwt_secret_key:
            val = self.jwt_secret_key.get_secret_value().strip()
            if val:
                return val
        if self.app_env.lower() == "production":
            raise RuntimeError("JWT_SECRET_KEY must be configured in production.")
        return _DEV_FALLBACK_JWT_SECRET

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: Any) -> List[str]:
        """Accept either a JSON array or a comma-separated string of origins."""
        if isinstance(value, str):
            stripped = value.strip()
            if not stripped:
                return []
            if stripped.startswith("["):
                parsed = json.loads(stripped)
                return [str(origin).strip().rstrip("/") for origin in parsed if str(origin).strip()]
            return [item.strip().rstrip("/") for item in stripped.split(",") if item.strip()]
        if isinstance(value, list):
            return [str(origin).strip().rstrip("/") for origin in value if str(origin).strip()]
        return value

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance so env files are parsed once."""
    return Settings()
