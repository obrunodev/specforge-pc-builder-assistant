"""REST API v1 endpoints for SpecForge intake, recommendations, builds, sessions, and LLM usage."""

from typing import Annotated, cast

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlmodel import Session

from app.ai import (
    LlmUsageRepository,
    RecommendationService,
    build_intake_options,
    get_llm_provider,
)
from app.api.deps import get_db_session
from app.contract import (
    BuildIntake,
    BuildListResponse,
    BuildRecommendation,
    ErrorResponse,
    IntakeInterpretation,
    IntakeOptions,
    InterpretIntakeRequest,
    LlmUsageStatus,
    SaveBuildRequest,
    SavedBuild,
    SessionHistory,
)
from app.core.config import Settings
from app.db import BuildRepository, SessionRepository

router = APIRouter(prefix="/api/v1")

DbSession = Annotated[Session, Depends(get_db_session)]


def _get_settings(request: Request) -> Settings:
    return cast(Settings, request.app.state.settings)


@router.get(
    "/intake/options",
    response_model=IntakeOptions,
    tags=["intake"],
    summary="Listar opções do assistente (perfis de risco, faixas, usos, jogos e programas)",
)
def get_intake_options() -> IntakeOptions:
    return build_intake_options()


@router.post(
    "/intake/interpret",
    response_model=IntakeInterpretation,
    responses={422: {"model": ErrorResponse, "description": "Erro de validação"}},
    tags=["intake"],
    summary="Interpretar pedido em texto livre e sugerir campos estruturados",
)
def interpret_intake(
    payload: InterpretIntakeRequest,
    request: Request,
    db: DbSession,
) -> IntakeInterpretation:
    settings = _get_settings(request)
    provider = get_llm_provider(db_session=db, settings=settings)
    options = build_intake_options()
    return provider.interpret_intake(payload.free_text, options)


@router.post(
    "/recommendations",
    response_model=BuildRecommendation,
    responses={
        422: {"model": ErrorResponse, "description": "Erro de validação"},
        503: {"model": ErrorResponse, "description": "Serviço indisponível"},
    },
    tags=["recommendations"],
    summary="Gerar recomendação completa de PC (peças, alertas, links e cues do mascote)",
)
def create_recommendation(
    intake: BuildIntake,
    request: Request,
    db: DbSession,
) -> BuildRecommendation:
    settings = _get_settings(request)
    session_repo = SessionRepository(db)
    created_session = session_repo.create(intake=intake)

    user_summary = (
        intake.free_text.strip()
        if intake.free_text and intake.free_text.strip()
        else (
            f"Orçamento: R$ {intake.budget_brl or intake.price_band} · "
            f"Perfil: {intake.risk_tier.value} · "
            f"Usos: {', '.join(u.value for u in intake.use_cases)}"
        )
    )
    session_repo.add_message(created_session.id, role="user", content=user_summary)

    provider = get_llm_provider(db_session=db, settings=settings)
    service = RecommendationService(provider=provider)
    try:
        recommendation = service.recommend(intake, session_id=created_session.id)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    session_repo.add_message(
        created_session.id,
        role="assistant",
        content=recommendation.assistant.message,
        mascot_state=recommendation.assistant.mascot_state,
    )
    return recommendation


@router.post(
    "/builds",
    response_model=SavedBuild,
    status_code=status.HTTP_201_CREATED,
    responses={422: {"model": ErrorResponse, "description": "Erro de validação"}},
    tags=["builds"],
    summary="Salvar uma recomendação de build no banco local",
)
def save_build(payload: SaveBuildRequest, db: DbSession) -> SavedBuild:
    repo = BuildRepository(db)
    return repo.create(payload.recommendation, title=payload.title)


@router.get(
    "/builds",
    response_model=BuildListResponse,
    tags=["builds"],
    summary="Listar builds salvas com paginação",
)
def list_builds(
    db: DbSession,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> BuildListResponse:
    repo = BuildRepository(db)
    return repo.list(limit=limit, offset=offset)


@router.get(
    "/builds/{build_id}",
    response_model=SavedBuild,
    responses={404: {"model": ErrorResponse, "description": "Build não encontrada"}},
    tags=["builds"],
    summary="Buscar detalhes completos de uma build salva",
)
def get_build(build_id: str, db: DbSession) -> SavedBuild:
    repo = BuildRepository(db)
    saved = repo.get(build_id)
    if saved is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Build não encontrada.",
        )
    return saved


@router.delete(
    "/builds/{build_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={404: {"model": ErrorResponse, "description": "Build não encontrada"}},
    tags=["builds"],
    summary="Excluir uma build salva",
)
def delete_build(build_id: str, db: DbSession) -> Response:
    repo = BuildRepository(db)
    if not repo.delete(build_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Build não encontrada.",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/builds/{build_id}/duplicate",
    response_model=SavedBuild,
    status_code=status.HTTP_201_CREATED,
    responses={404: {"model": ErrorResponse, "description": "Build não encontrada"}},
    tags=["builds"],
    summary="Duplicar uma build salva criando cópia independente",
)
def duplicate_build(build_id: str, db: DbSession) -> SavedBuild:
    repo = BuildRepository(db)
    duplicated = repo.duplicate(build_id)
    if duplicated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Build não encontrada.",
        )
    return duplicated


@router.get(
    "/sessions/{session_id}",
    response_model=SessionHistory,
    responses={404: {"model": ErrorResponse, "description": "Sessão não encontrada"}},
    tags=["sessions"],
    summary="Consultar histórico de conversa de uma sessão do assistente",
)
def get_session_history(session_id: str, db: DbSession) -> SessionHistory:
    repo = SessionRepository(db)
    history = repo.get(session_id)
    if history is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sessão não encontrada.",
        )
    return history


@router.get(
    "/llm/usage",
    response_model=LlmUsageStatus,
    tags=["llm"],
    summary="Consultar gasto estimado com LLM no mês corrente e status do teto",
)
def get_llm_usage(request: Request, db: DbSession) -> LlmUsageStatus:
    settings = _get_settings(request)
    repo = LlmUsageRepository(db, settings=settings)
    return repo.current_month_spend()
