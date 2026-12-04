"""LLM pricing loader, monthly USD budget enforcement, and usage persistence."""

import logging
from datetime import UTC, date, datetime
from functools import lru_cache
from pathlib import Path

import yaml
from sqlalchemy import func
from sqlmodel import Session, select

from app.catalog import DEFAULT_DATA_DIR
from app.contract import LlmUsageStatus, StrictModel
from app.core.config import Settings, get_settings
from app.db.models import LlmUsageRecord, utc_now

logger = logging.getLogger(__name__)


class ModelPricing(StrictModel):
    """Per-million-token USD pricing for an LLM model."""

    input_per_mtok_usd: float
    output_per_mtok_usd: float
    cache_read_per_mtok_usd: float
    cache_write_per_mtok_usd: float


class LlmPricingConfig(StrictModel):
    """Schema for backend/data/llm_pricing.yaml."""

    last_reviewed: date
    notes: str = ""
    models: dict[str, ModelPricing]


@lru_cache(maxsize=1)
def get_llm_pricing(data_dir: Path = DEFAULT_DATA_DIR) -> LlmPricingConfig:
    """Load and cache LLM pricing configuration from YAML."""
    raw = yaml.safe_load((data_dir / "llm_pricing.yaml").read_text(encoding="utf-8"))
    return LlmPricingConfig.model_validate(raw)


def current_year_month(now: datetime | None = None) -> str:
    """Return current UTC month string (YYYY-MM)."""
    dt = now or datetime.now(UTC)
    return dt.strftime("%Y-%m")


def estimate_call_cost_usd(
    model: str,
    input_tokens: int,
    output_tokens: int,
    cache_write_tokens: int = 0,
    cache_read_tokens: int = 0,
) -> float:
    """Compute estimated USD cost from token counts using backend/data/llm_pricing.yaml."""
    pricing_cfg = get_llm_pricing()
    rates = pricing_cfg.models.get(model) or pricing_cfg.models["default"]
    cost = (
        (input_tokens / 1_000_000) * rates.input_per_mtok_usd
        + (output_tokens / 1_000_000) * rates.output_per_mtok_usd
        + (cache_write_tokens / 1_000_000) * rates.cache_write_per_mtok_usd
        + (cache_read_tokens / 1_000_000) * rates.cache_read_per_mtok_usd
    )
    return round(cost, 6)


def estimate_max_call_cost_usd(
    model: str, max_input_tokens: int = 8000, max_output_tokens: int = 1500
) -> float:
    """Upper-bound cost estimate used for pre-flight monthly budget gating."""
    return estimate_call_cost_usd(
        model=model,
        input_tokens=max_input_tokens,
        output_tokens=max_output_tokens,
    )


class LlmUsageRepository:
    """SQLite persistence and monthly budget checker for real LLM calls."""

    def __init__(self, session: Session, settings: Settings | None = None) -> None:
        self._session = session
        self._settings = settings or get_settings()

    def record_usage(
        self,
        *,
        operation: str,
        model: str,
        input_tokens: int,
        output_tokens: int,
        cache_write_tokens: int = 0,
        cache_read_tokens: int = 0,
        latency_ms: int = 0,
        year_month: str | None = None,
    ) -> LlmUsageRecord:
        cost = estimate_call_cost_usd(
            model=model,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            cache_write_tokens=cache_write_tokens,
            cache_read_tokens=cache_read_tokens,
        )
        ym = year_month or current_year_month()
        record = LlmUsageRecord(
            created_at=utc_now(),
            year_month=ym,
            operation=operation,
            model=model,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            cache_write_tokens=cache_write_tokens,
            cache_read_tokens=cache_read_tokens,
            estimated_cost_usd=cost,
            latency_ms=latency_ms,
        )
        self._session.add(record)
        self._session.commit()
        self._session.refresh(record)

        status = self.current_month_spend(ym)
        if status.monthly_budget_usd > 0 and status.spent_usd >= status.monthly_budget_usd * 0.8:
            logger.warning(
                "LLM monthly spend reached %.1f%% of cap ($%.4f / $%.2f)",
                (status.spent_usd / status.monthly_budget_usd) * 100,
                status.spent_usd,
                status.monthly_budget_usd,
            )
        return record

    def current_month_spend(self, year_month: str | None = None) -> LlmUsageStatus:
        """Return aggregated LLM usage and remaining cap for the given/current month."""
        ym = year_month or current_year_month()
        stmt = select(
            func.coalesce(func.sum(LlmUsageRecord.estimated_cost_usd), 0.0),
            func.count(LlmUsageRecord.id),  # type: ignore[arg-type]
        ).where(LlmUsageRecord.year_month == ym)
        spent_raw, count_raw = self._session.exec(stmt).one()
        spent = round(float(spent_raw or 0.0), 6)
        budget = float(self._settings.llm_monthly_budget_usd)
        remaining = round(max(0.0, budget - spent), 6)
        return LlmUsageStatus(
            month=ym,
            provider=self._settings.llm_provider,
            model=self._settings.llm_model,
            monthly_budget_usd=budget,
            spent_usd=spent,
            remaining_usd=remaining,
            budget_reached=spent >= budget,
            total_calls=int(count_raw or 0),
        )

    def can_spend(self, max_call_cost_usd: float, year_month: str | None = None) -> bool:
        """Return True iff current monthly spend + worst-case call cost stays within cap."""
        status = self.current_month_spend(year_month)
        return (status.spent_usd + max_call_cost_usd) <= status.monthly_budget_usd
