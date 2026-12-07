"""FastAPI application factory and entrypoint."""

from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import APIRouter, FastAPI

from app.api.routes.auth import router as auth_router
from app.api.routes.drafts import router as drafts_router
from app.api.routes.email_ai import router as email_ai_router
from app.api.routes.health import router as health_router
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import get_logger, setup_logging
from app.core.security import configure_security
from app.db.session import create_db_engine, init_db


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build and configure the FastAPI application instance."""
    app_settings = settings or get_settings()
    setup_logging(app_settings.log_level)
    logger = get_logger(__name__)

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
        engine = create_db_engine(app_settings.database_url)
        init_db(engine)
        logger.info("Database schema initialized")
        yield
        engine.dispose()

    app = FastAPI(
        title=app_settings.app_name,
        version=app_settings.app_version,
        debug=app_settings.debug,
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    if settings is not None:
        app.dependency_overrides[get_settings] = lambda: settings

    configure_security(app, app_settings)
    register_exception_handlers(app)

    api_v1_router = APIRouter(prefix=app_settings.api_v1_prefix)
    api_v1_router.include_router(health_router)
    api_v1_router.include_router(auth_router)
    api_v1_router.include_router(drafts_router)
    api_v1_router.include_router(email_ai_router)
    app.include_router(api_v1_router)

    logger.info(
        "Initialized %s v%s in %s mode",
        app_settings.app_name,
        app_settings.app_version,
        app_settings.app_env,
    )
    return app


app = create_app()
