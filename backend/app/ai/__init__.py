from sqlmodel import Session

from app.ai.budget import (
    LlmUsageRepository,
    current_year_month,
    estimate_call_cost_usd,
    estimate_max_call_cost_usd,
    get_llm_pricing,
)
from app.ai.mock_provider import MockProvider
from app.ai.provider import LLMProvider, RecommendationNarrative
from app.ai.recommendation_service import RecommendationService, build_intake_options
from app.ai.vertex_provider import VertexClaudeProvider
from app.core.config import Settings, get_settings


def get_llm_provider(
    db_session: Session | None = None, settings: Settings | None = None
) -> LLMProvider:
    """Factory returning MockProvider (default) or VertexClaudeProvider when configured."""
    cfg = settings or get_settings()
    if cfg.llm_provider == "vertex" and cfg.google_cloud_project.strip():
        return VertexClaudeProvider(db_session=db_session, settings=cfg)
    return MockProvider(mark_as_fallback=False)


__all__ = [
    "LLMProvider",
    "LlmUsageRepository",
    "MockProvider",
    "RecommendationNarrative",
    "RecommendationService",
    "VertexClaudeProvider",
    "build_intake_options",
    "current_year_month",
    "estimate_call_cost_usd",
    "estimate_max_call_cost_usd",
    "get_llm_pricing",
    "get_llm_provider",
]
