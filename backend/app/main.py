from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.engine import Engine
from sqlmodel import SQLModel

from app.api.health import router as health_router
from app.api.v1 import router as v1_router
from app.catalog import get_catalog, get_requirements_catalog
from app.contract import CONTRACT_VERSION, ErrorDetail, ErrorResponse
from app.core.config import Settings, get_settings
from app.core.logging import configure_logging
from app.db import create_db_engine
from app.db import models as _db_models  # noqa: F401


@asynccontextmanager
async def lifespan(application: FastAPI) -> AsyncIterator[None]:
    """Validate curated data catalogs and ensure SQLite schema exists on startup."""
    get_catalog()
    get_requirements_catalog()
    SQLModel.metadata.create_all(application.state.db_engine)
    yield


def create_app(
    settings: Settings | None = None,
    *,
    db_engine: Engine | None = None,
) -> FastAPI:
    """Create and configure the FastAPI application."""
    cfg = settings or get_settings()
    configure_logging(cfg.log_level)

    application = FastAPI(
        title=cfg.app_name,
        version=cfg.app_version,
        description="API do SpecForge — Assistente Interativo de Montagem de PCs",
        lifespan=lifespan,
    )
    application.state.settings = cfg
    application.state.db_engine = db_engine or create_db_engine(cfg)

    application.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        details = [
            ErrorDetail(
                field=".".join(str(part) for part in err.get("loc", []) if part != "body") or None,
                message=str(err.get("msg", "Valor inválido.")),
            )
            for err in exc.errors()
        ]
        payload = ErrorResponse(
            code="validation_error",
            message="Alguns campos enviados são inválidos. Revise os dados e tente novamente.",
            details=details,
            contract_version=CONTRACT_VERSION,
        )
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=payload.model_dump(mode="json"),
        )

    @application.exception_handler(HTTPException)
    async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
        code_map = {
            404: "not_found",
            503: "service_unavailable",
        }
        payload = ErrorResponse(
            code=code_map.get(exc.status_code, f"http_{exc.status_code}"),
            message=str(exc.detail),
            details=[],
            contract_version=CONTRACT_VERSION,
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=payload.model_dump(mode="json"),
        )

    application.include_router(health_router)
    application.include_router(v1_router)
    return application


app = create_app()
