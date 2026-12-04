"""LLMProvider protocol and strict structured output schema for recommendation narratives."""

from typing import Protocol

from pydantic import Field

from app.contract import BuildIntake, IntakeInterpretation, IntakeOptions, Slot, StrictModel
from app.engine import CandidateBuild


class RecommendationNarrative(StrictModel):
    """Structured narrative returned by an LLMProvider after selecting a validated candidate."""

    selected_candidate_id: str = Field(
        min_length=2, description="ID of one of the provided validated candidates."
    )
    summary: str = Field(min_length=10, max_length=500, description="Executive summary in PT-BR.")
    part_reasons: dict[Slot, str] = Field(
        description="Clear PT-BR justification for each of the 8 slots."
    )
    assistant_message: str = Field(
        min_length=6, max_length=350, description="Summary line spoken by mascot Spark."
    )
    slot_messages: dict[Slot, str] = Field(
        default_factory=dict,
        description="Short PT-BR mascot presentation line per slot (max 240 chars).",
    )
    ai_fallback: bool = Field(
        default=False, description="True if deterministic mock narrative was used."
    )


class LLMProvider(Protocol):
    """Controlled single-shot LLM interface (never invents parts, never checks compatibility)."""

    def interpret_intake(self, free_text: str, options: IntakeOptions) -> IntakeInterpretation:
        """Convert free-text Portuguese description into structured BuildIntake suggestions."""
        ...

    def select_and_explain(
        self, intake: BuildIntake, candidates: list[CandidateBuild]
    ) -> RecommendationNarrative:
        """Pick one validated candidate ID and write clear PT-BR explanations and mascot cues."""
        ...
