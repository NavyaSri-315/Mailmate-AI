"""Shared Pytest fixtures for backend tests."""

from typing import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.db.base import Base
from app.db.session import create_db_engine, create_session_factory, get_db
from app.main import create_app


@pytest.fixture
def test_settings() -> Settings:
    """Provide isolated test settings without relying on a local .env file."""
    return Settings(
        _env_file=None,
        app_name="Mailmate-AI",
        app_version="0.1.0",
        app_env="testing",
        debug=False,
        log_level="WARNING",
        max_request_size_bytes=1024,
        database_url="sqlite:///:memory:",
    )


@pytest.fixture
def db_session() -> Generator[Session, None, None]:
    """Provide a clean, isolated in-memory SQLite session per test."""
    engine = create_db_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = create_session_factory(engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture
def client(
    test_settings: Settings, db_session: Session
) -> Generator[TestClient, None, None]:
    """Return a FastAPI TestClient bound to an isolated app and DB session."""
    app = create_app(settings=test_settings)

    def _override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
