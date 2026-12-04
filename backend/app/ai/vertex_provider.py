"""Vertex AI Claude Haiku 5.5 provider with strict budget cap, retry, and automatic fallback."""

import json
import logging
import time
from pathlib import Path
from typing import Any

from anthropic import (
    AnthropicVertex,
    APIConnectionError,
    APIStatusError,
    RateLimitError,
)
from pydantic import BaseModel, ValidationError
from sqlmodel import Session

from app.ai.budget import LlmUsageRepository, estimate_max_call_cost_usd
from app.ai.mock_provider import MAX_FREE_TEXT_CHARS, MockProvider
from app.ai.provider import RecommendationNarrative
from app.contract import BuildIntake, IntakeInterpretation, IntakeOptions, Slot
from app.core.config import Settings, get_settings
from app.engine import CandidateBuild

logger = logging.getLogger(__name__)

PROMPTS_DIR = Path(__file__).resolve().parent / "prompts"
MAX_TOKENS_INTERPRET = 1000
MAX_TOKENS_EXPLAIN = 1500
REQUEST_TIMEOUT_SECONDS = 25.0


def _load_prompt(filename: str) -> str:
    return (PROMPTS_DIR / filename).read_text(encoding="utf-8").strip()


class VertexClaudeProvider:
    """Controlled Claude Haiku 5.5 provider via Google Cloud Vertex AI with US$ monthly cap."""

    def __init__(
        self,
        *,
        db_session: Session | None = None,
        settings: Settings | None = None,
        client: Any | None = None,
    ) -> None:
        self._settings = settings or get_settings()
        self._usage_repo = (
            LlmUsageRepository(db_session, self._settings) if db_session is not None else None
        )
        self._fallback = MockProvider(mark_as_fallback=True)
        self._client = client

    def _get_client(self) -> Any:
        if self._client is None:
            self._client = AnthropicVertex(
                project_id=self._settings.google_cloud_project,
                region=self._settings.google_cloud_region,
                timeout=REQUEST_TIMEOUT_SECONDS,
                max_retries=1,
            )
        return self._client

    def _within_budget(self, max_output_tokens: int) -> bool:
        if self._usage_repo is None:
            return True
        worst_case = estimate_max_call_cost_usd(
            model=self._settings.llm_model,
            max_input_tokens=6000,
            max_output_tokens=max_output_tokens,
        )
        allowed = self._usage_repo.can_spend(worst_case)
        if not allowed:
            logger.warning(
                "Monthly LLM budget cap ($%.2f) reached; skipping Vertex AI call and falling back.",
                self._settings.llm_monthly_budget_usd,
            )
        return allowed

    def _call_structured(
        self,
        *,
        operation: str,
        system_prompt: str,
        user_payload: str,
        output_model: type[BaseModel],
        max_tokens: int,
    ) -> BaseModel | None:
        if not self._within_budget(max_tokens):
            return None

        client = self._get_client()
        for attempt in range(2):
            t0 = time.perf_counter()
            try:
                response = client.messages.parse(
                    model=self._settings.llm_model,
                    max_tokens=max_tokens,
                    system=[
                        {
                            "type": "text",
                            "text": system_prompt,
                            "cache_control": {"type": "ephemeral"},
                        }
                    ],
                    messages=[{"role": "user", "content": user_payload}],
                    output_format=output_model,
                    output_config={"effort": self._settings.llm_effort},
                )
            except (RateLimitError, APIStatusError, APIConnectionError) as exc:
                logger.warning(
                    "Vertex AI call failed on %s (attempt %d): %s",
                    operation,
                    attempt + 1,
                    type(exc).__name__,
                )
                continue
            except Exception as exc:  # pragma: no cover - defensive guard
                logger.warning(
                    "Unexpected error calling Vertex AI on %s: %s", operation, type(exc).__name__
                )
                break

            latency_ms = int((time.perf_counter() - t0) * 1000)
            usage = getattr(response, "usage", None)
            in_tok = int(getattr(usage, "input_tokens", 0) or 0)
            out_tok = int(getattr(usage, "output_tokens", 0) or 0)
            cache_w = int(getattr(usage, "cache_creation_input_tokens", 0) or 0)
            cache_r = int(getattr(usage, "cache_read_input_tokens", 0) or 0)

            if self._usage_repo is not None:
                rec = self._usage_repo.record_usage(
                    operation=operation,
                    model=self._settings.llm_model,
                    input_tokens=in_tok,
                    output_tokens=out_tok,
                    cache_write_tokens=cache_w,
                    cache_read_tokens=cache_r,
                    latency_ms=latency_ms,
                )
                logger.info(
                    "Vertex AI %s completed: in=%d out=%d cache_read=%d cost=$%.6f latency=%dms",
                    operation,
                    in_tok,
                    out_tok,
                    cache_r,
                    rec.estimated_cost_usd,
                    latency_ms,
                )

            stop_reason = getattr(response, "stop_reason", None)
            if stop_reason in {"refusal", "max_tokens"}:
                logger.warning(
                    "Vertex AI %s stopped with stop_reason=%s; falling back to mock narrative.",
                    operation,
                    stop_reason,
                )
                return None

            parsed = getattr(response, "parsed_output", None)
            if parsed is not None:
                try:
                    return output_model.model_validate(parsed)
                except ValidationError:
                    logger.warning("Vertex AI %s output failed Pydantic validation.", operation)
                    continue
        return None

    def interpret_intake(self, free_text: str, options: IntakeOptions) -> IntakeInterpretation:
        trimmed = free_text.strip()[:MAX_FREE_TEXT_CHARS]
        payload = json.dumps(
            {
                "free_text": trimmed,
                "allowed_targets": [{"id": t.id, "name": t.name} for t in options.targets],
                "allowed_use_cases": [u.id.value for u in options.use_cases],
                "allowed_resolutions": [r.value for r in options.resolutions],
                "allowed_risk_tiers": [r.id.value for r in options.risk_tiers],
            },
            ensure_ascii=False,
        )
        parsed = self._call_structured(
            operation="interpret_intake",
            system_prompt=_load_prompt("interpret_intake.md"),
            user_payload=payload,
            output_model=IntakeInterpretation,
            max_tokens=MAX_TOKENS_INTERPRET,
        )
        if isinstance(parsed, IntakeInterpretation):
            valid_target_ids = {t.id for t in options.targets}
            filtered_targets = [
                tid for tid in parsed.suggested_intake.targets if tid in valid_target_ids
            ]
            parsed.suggested_intake.targets = filtered_targets
            parsed.matched_targets = [
                tid for tid in parsed.matched_targets if tid in valid_target_ids
            ]
            parsed.ai_fallback = False
            return parsed
        return self._fallback.interpret_intake(trimmed, options)

    def select_and_explain(
        self, intake: BuildIntake, candidates: list[CandidateBuild]
    ) -> RecommendationNarrative:
        if not candidates:
            raise ValueError("Cannot select narrative from empty candidate list.")

        valid_ids = {c.id for c in candidates}
        candidate_summaries = [
            {
                "id": c.id,
                "label": c.label,
                "highlight": c.highlight,
                "price_band": c.price_band.value,
                "risk_tier": c.risk_tier.value,
                "score": c.score,
                "bottleneck_summary": c.bottleneck_summary,
                "parts": {
                    slot.value: {
                        "id": part.id,
                        "name": part.name,
                        "brand": part.brand,
                        "notes": part.notes,
                        "deterministic_reason": c.part_reasons.get(slot, ""),
                    }
                    for slot, part in c.parts.items()
                },
                "alerts": [
                    {"severity": a.severity.value, "title": a.title, "message": a.message}
                    for a in c.alerts
                ],
            }
            for c in candidates
        ]
        payload = json.dumps(
            {
                "intake": intake.model_dump(mode="json"),
                "candidates": candidate_summaries,
            },
            ensure_ascii=False,
        )
        parsed = self._call_structured(
            operation="select_and_explain",
            system_prompt=_load_prompt("select_and_explain.md"),
            user_payload=payload,
            output_model=RecommendationNarrative,
            max_tokens=MAX_TOKENS_EXPLAIN,
        )
        if isinstance(parsed, RecommendationNarrative):
            if parsed.selected_candidate_id not in valid_ids:
                logger.warning(
                    "LLM selected invalid candidate id '%s' (valid=%s); using fallback.",
                    parsed.selected_candidate_id,
                    sorted(valid_ids),
                )
                return self._fallback.select_and_explain(intake, candidates)
            if set(parsed.part_reasons.keys()) != set(Slot):
                chosen = next(c for c in candidates if c.id == parsed.selected_candidate_id)
                for slot in Slot:
                    parsed.part_reasons.setdefault(slot, chosen.part_reasons[slot])
            parsed.ai_fallback = False
            return parsed

        return self._fallback.select_and_explain(intake, candidates)
