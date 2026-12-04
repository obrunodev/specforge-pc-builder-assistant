from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

from app.contract.enums import (
    SLOT_VARIANTS,
    AlertKind,
    AlertSeverity,
    MascotState,
    PriceBand,
    RequirementFitStatus,
    Resolution,
    RgbMode,
    RiskTier,
    Slot,
    Store,
    UseCase,
)
from app.contract.specs import PartSpecs

CONTRACT_VERSION = "1.0.0"

HexColor = Annotated[
    str,
    StringConstraints(pattern=r"^#[0-9A-Fa-f]{6}$"),
    Field(description="Six-digit hexadecimal RGB color (e.g., #22D3EE)."),
]


class StrictModel(BaseModel):
    """Base contract model enforcing strict schema validation (extra='forbid')."""

    model_config = ConfigDict(extra="forbid")


class RgbConfig(StrictModel):
    """RGB lighting configuration consumed by the 3D scene."""

    enabled: bool = Field(description="Whether emissive RGB lighting is enabled on this part.")
    mode: RgbMode = Field(description="RGB animation mode.")
    palette: list[HexColor] = Field(
        default_factory=list, description="Ordered list of hex colors used by the RGB effect."
    )


class DimensionsMm(StrictModel):
    """Optional physical dimensions in millimeters used by the 3D scene."""

    length_mm: int | None = Field(default=None, ge=10, le=700, description="Length in mm.")
    height_mm: int | None = Field(default=None, ge=10, le=700, description="Height in mm.")
    width_mm: int | None = Field(default=None, ge=10, le=500, description="Width in mm.")


class VisualStyle(StrictModel):
    """3D visual representation metadata for a hardware component."""

    variant: str = Field(
        min_length=2,
        description="Slot-specific geometry variant (e.g., dual_fan, air_tower, mid_tower_glass).",
    )
    primary_color: HexColor = Field(description="Primary chassis/body hex color.")
    accent_color: HexColor = Field(description="Secondary trim or emissive accent hex color.")
    rgb: RgbConfig = Field(description="Emissive RGB lighting behavior.")
    dimensions: DimensionsMm | None = Field(
        default=None, description="Optional physical dimensions in mm."
    )


class Part(StrictModel):
    """Curated hardware component exposed through the API contract."""

    id: str = Field(min_length=2, description="Stable catalog identifier.")
    slot: Slot = Field(description="Target PC slot for this part.")
    name: str = Field(min_length=2, description="Real hardware model name (e.g., Ryzen 5 5600).")
    brand: str = Field(min_length=1, description="Manufacturer or brand name.")
    specs: PartSpecs = Field(description="Typed technical specifications for this slot.")
    price_band: PriceBand = Field(description="Relative price tier of the component.")
    risk_tiers: list[RiskTier] = Field(
        min_length=1, description="Risk profiles that allow this component."
    )
    visual_style: VisualStyle = Field(description="3D rendering variant, palette, and RGB config.")
    search_query: str = Field(
        min_length=2, description="Normalized search query for online stores."
    )

    @model_validator(mode="after")
    def validate_slot_consistency(self) -> "Part":
        if self.specs.kind != self.slot.value:
            raise ValueError(
                f"Part specs kind '{self.specs.kind}' does not match slot '{self.slot.value}'."
            )
        allowed_variants = SLOT_VARIANTS[self.slot]
        if self.visual_style.variant not in allowed_variants:
            allowed_str = ", ".join(sorted(allowed_variants))
            raise ValueError(
                f"Invalid visual_style.variant '{self.visual_style.variant}' for slot "
                f"'{self.slot.value}'. Allowed: {allowed_str}."
            )
        return self


class SearchLink(StrictModel):
    """Direct store search URL for a component (no real-time scraping)."""

    store: Store = Field(description="Retailer identifier.")
    url: str = Field(min_length=8, description="Encoded search URL for the retailer.")
    label: str = Field(min_length=2, description="Human-readable retailer button label.")


class Alert(StrictModel):
    """Diagnostic alert emitted by compatibility, bottleneck, requirement, or risk rules."""

    id: str = Field(min_length=2, description="Stable diagnostic rule identifier.")
    kind: AlertKind = Field(description="Alert domain category.")
    severity: AlertSeverity = Field(description="Severity level (info, warning, critical).")
    title: str = Field(min_length=2, description="Short headline in PT-BR.")
    message: str = Field(min_length=4, description="Clear explanation in PT-BR.")
    related_slots: list[Slot] = Field(
        default_factory=list, description="Slots associated with this alert."
    )
    suggestion: str | None = Field(
        default=None, description="Actionable suggestion to resolve or mitigate the alert."
    )


class BuildPart(StrictModel):
    """Component selected inside a build with justification, links, and assembly order."""

    part: Part = Field(description="Curated hardware component.")
    reason: str = Field(min_length=4, description="Clear justification in PT-BR for this choice.")
    search_links: list[SearchLink] = Field(
        default_factory=list, description="Store search links filtered by risk tier."
    )
    assembly_order: int = Field(ge=1, le=8, description="1-based assembly choreography step.")


class RequirementFit(StrictModel):
    """Estimated adequacy of a build for a specific game or software."""

    target_id: str = Field(min_length=2, description="Game or software catalog id.")
    target_name: str = Field(min_length=2, description="Display name of the game or software.")
    status: RequirementFitStatus = Field(description="Estimated requirement fit level.")
    notes: str = Field(
        min_length=4, description="Honest qualitative explanation (no exact FPS claims)."
    )


class MascotCue(StrictModel):
    """Scripted reaction cue for the Spark mascot synchronized with assembly."""

    at_slot: Slot | None = Field(
        default=None, description="Optional slot where this cue should fire during assembly."
    )
    state: MascotState = Field(description="Target mascot state.")
    message: str = Field(min_length=2, max_length=280, description="Short PT-BR speech line.")


class AssistantPayload(StrictModel):
    """Mascot presentation payload attached to a build recommendation."""

    mascot_state: MascotState = Field(description="Initial or summary state of the mascot.")
    message: str = Field(min_length=2, max_length=400, description="Primary summary speech line.")
    cues: list[MascotCue] = Field(
        default_factory=list, description="Ordered mascot cues during 3D assembly."
    )


class BuildPreferences(StrictModel):
    """Optional user aesthetic and brand preferences."""

    rgb: Literal["yes", "no", "indifferent"] = Field(
        default="indifferent", description="RGB lighting preference."
    )
    case_size: Literal["mid_tower_glass", "compact_glass", "any"] = Field(
        default="any", description="Preferred case form factor."
    )
    avoid_brands: list[str] = Field(
        default_factory=list, description="Brand names the user prefers to avoid."
    )


class BuildIntake(StrictModel):
    """Structured user requirements gathered by the assistant wizard."""

    budget_brl: int | None = Field(
        default=None, ge=1500, le=50000, description="Estimated budget in Brazilian Reais (BRL)."
    )
    price_band: PriceBand | None = Field(
        default=None, description="Explicit price band (required when budget_brl is omitted)."
    )
    use_cases: list[UseCase] = Field(min_length=1, description="Selected primary workloads.")
    targets: list[str] = Field(
        default_factory=list, description="Catalog IDs of desired games or applications."
    )
    free_text: str | None = Field(
        default=None, max_length=1000, description="Optional natural language description."
    )
    resolution: Resolution | None = Field(
        default=None, description="Target resolution when gaming is selected."
    )
    target_fps: int | None = Field(
        default=None, ge=30, le=360, description="Target frame rate hint for gaming."
    )
    risk_tier: RiskTier = Field(
        default=RiskTier.BALANCED, description="Selected risk tolerance profile."
    )
    preferences: BuildPreferences = Field(
        default_factory=BuildPreferences, description="Optional user preferences."
    )

    @model_validator(mode="after")
    def validate_budget_or_band(self) -> "BuildIntake":
        if self.budget_brl is None and self.price_band is None:
            raise ValueError("Either 'budget_brl' or 'price_band' must be provided.")
        return self


class RiskTierOption(StrictModel):
    """Descriptive option for a risk profile presented in the wizard."""

    id: RiskTier = Field(description="Canonical risk tier id.")
    label: str = Field(description="Display title in PT-BR.")
    description: str = Field(description="Short explanation in PT-BR.")
    pros: list[str] = Field(description="Key advantages.")
    cons: list[str] = Field(description="Key trade-offs.")
    allowed_stores: list[Store] = Field(description="Stores enabled for this tier.")


class PriceBandRange(StrictModel):
    """Indicative BRL budget range for a price band."""

    id: PriceBand = Field(description="Canonical price band id.")
    label: str = Field(description="Display title in PT-BR.")
    min_brl: int = Field(ge=0, description="Approximate lower bound in BRL.")
    max_brl: int | None = Field(default=None, description="Approximate upper bound in BRL.")
    description: str = Field(description="Typical profile description in PT-BR.")


class UseCaseOption(StrictModel):
    """Selectable workload option."""

    id: UseCase = Field(description="Canonical use case id.")
    label: str = Field(description="Display title in PT-BR.")
    description: str = Field(description="Short workload description.")


class TargetOption(StrictModel):
    """Selectable game or software option from the requirements catalog."""

    id: str = Field(description="Canonical requirement target id.")
    name: str = Field(description="Display name.")
    category: Literal["game", "software"] = Field(description="Target category.")


class IntakeOptions(StrictModel):
    """Metadata returned by GET /api/v1/intake/options to populate the assistant UI."""

    contract_version: str = Field(default=CONTRACT_VERSION, description="Contract semver.")
    risk_tiers: list[RiskTierOption] = Field(description="Available risk profiles.")
    price_bands: list[PriceBandRange] = Field(description="Indicative budget bands in BRL.")
    use_cases: list[UseCaseOption] = Field(description="Available workload options.")
    resolutions: list[Resolution] = Field(description="Supported gaming resolutions.")
    targets: list[TargetOption] = Field(description="Available games and applications.")


class InterpretIntakeRequest(StrictModel):
    """Request payload for natural-language intake interpretation."""

    free_text: str = Field(
        min_length=3, max_length=1000, description="User description in Portuguese."
    )


class IntakeInterpretation(StrictModel):
    """Structured interpretation of free-text input requiring user confirmation."""

    suggested_intake: BuildIntake = Field(description="Pre-filled structured intake.")
    understood_summary: str = Field(description="Summary in PT-BR of what was extracted.")
    uncertainties: list[str] = Field(
        default_factory=list, description="Ambiguous or missing details to confirm."
    )
    matched_targets: list[str] = Field(
        default_factory=list, description="Catalog IDs recognized from the text."
    )
    ai_fallback: bool = Field(
        default=False, description="True if deterministic parser fallback was used."
    )


class AlternativeSummary(StrictModel):
    """Compact summary of an alternative candidate configuration."""

    id: str = Field(min_length=2, description="Candidate identifier.")
    label: str = Field(min_length=2, description="Short profile label (e.g., Foco em GPU).")
    risk_tier: RiskTier = Field(description="Risk tier of the alternative.")
    price_band: PriceBand = Field(description="Price band of the alternative.")
    highlight: str = Field(description="One-sentence trade-off explanation in PT-BR.")
    key_parts: dict[Slot, str] = Field(description="Key part names keyed by slot.")


class BuildRecommendation(StrictModel):
    """Primary recommendation contract connecting backend engine, AI, 3D scene, and mascot."""

    contract_version: str = Field(default=CONTRACT_VERSION, description="Contract semver.")
    build_id: str | None = Field(default=None, description="Optional saved build UUID.")
    session_id: str | None = Field(default=None, description="Optional assistant session UUID.")
    intake: BuildIntake = Field(description="Normalized user intake used for this recommendation.")
    risk_tier: RiskTier = Field(description="Applied risk tier.")
    price_band: PriceBand = Field(description="Resolved price band.")
    parts: list[BuildPart] = Field(
        min_length=len(Slot),
        max_length=len(Slot),
        description="Exactly one BuildPart for each of the 8 mandatory slots.",
    )
    alerts: list[Alert] = Field(
        default_factory=list, description="Deduplicated diagnostic alerts ordered by severity."
    )
    requirement_fits: list[RequirementFit] = Field(
        default_factory=list, description="Adequacy assessment per requested game/software."
    )
    bottleneck_summary: str = Field(
        min_length=4, description="Qualitative CPU/GPU/RAM balance explanation in PT-BR."
    )
    summary: str = Field(min_length=4, description="Executive summary of the recommended PC.")
    alternatives: list[AlternativeSummary] = Field(
        default_factory=list, description="Optional alternative candidate summaries."
    )
    assistant: AssistantPayload = Field(
        description="Mascot state, summary line, and assembly cues."
    )
    ai_fallback: bool = Field(
        default=False, description="True if deterministic mock narrative was used instead of LLM."
    )

    @model_validator(mode="after")
    def validate_all_mandatory_slots(self) -> "BuildRecommendation":
        slots = [bp.part.slot for bp in self.parts]
        expected = set(Slot)
        found = set(slots)
        if len(slots) != len(expected) or found != expected:
            missing = sorted(s.value for s in expected - found)
            raise ValueError(
                f"BuildRecommendation must contain exactly 1 part per mandatory slot. "
                f"Missing: {missing}."
            )
        return self


class SaveBuildRequest(StrictModel):
    """Payload to persist a generated recommendation."""

    title: str | None = Field(
        default=None, max_length=120, description="Optional custom build title."
    )
    recommendation: BuildRecommendation = Field(description="Complete recommendation snapshot.")


class SavedBuild(StrictModel):
    """Persisted build with full contract snapshot."""

    id: str = Field(description="Build UUID.")
    title: str = Field(description="User-defined or generated title.")
    created_at: datetime = Field(description="Creation timestamp (UTC).")
    updated_at: datetime = Field(description="Last update timestamp (UTC).")
    risk_tier: RiskTier = Field(description="Build risk tier.")
    price_band: PriceBand = Field(description="Build price band.")
    contract_version: str = Field(description="Contract version stored in the snapshot.")
    is_legacy_contract: bool = Field(
        default=False, description="True when snapshot major contract_version differs from current."
    )
    recommendation: BuildRecommendation = Field(description="Full recommendation snapshot.")


class BuildSummary(StrictModel):
    """Lightweight saved build representation for history lists."""

    id: str = Field(description="Build UUID.")
    title: str = Field(description="Build title.")
    created_at: datetime = Field(description="Creation timestamp (UTC).")
    risk_tier: RiskTier = Field(description="Build risk tier.")
    price_band: PriceBand = Field(description="Build price band.")
    contract_version: str = Field(description="Snapshot contract version.")
    is_legacy_contract: bool = Field(default=False, description="True if stored contract is older.")
    key_parts: dict[Slot, str] = Field(
        default_factory=dict, description="Summary map of main component names by slot."
    )


class BuildListResponse(StrictModel):
    """Paginated response of saved build summaries."""

    items: list[BuildSummary] = Field(description="Saved build summaries.")
    total: int = Field(ge=0, description="Total number of saved builds.")
    limit: int = Field(ge=1, description="Page size.")
    offset: int = Field(ge=0, description="Page offset.")


class SessionMessageSchema(StrictModel):
    """Single message stored in an assistant session."""

    id: str = Field(description="Message UUID.")
    role: Literal["user", "assistant"] = Field(description="Sender role.")
    content: str = Field(description="Message text.")
    mascot_state: MascotState | None = Field(default=None, description="Mascot state if assistant.")
    created_at: datetime = Field(description="Timestamp (UTC).")


class SessionHistory(StrictModel):
    """Assistant conversation session and messages."""

    id: str = Field(description="Session UUID.")
    created_at: datetime = Field(description="Session creation timestamp (UTC).")
    intake: BuildIntake | None = Field(default=None, description="Last structured intake state.")
    messages: list[SessionMessageSchema] = Field(
        default_factory=list, description="Ordered conversation messages."
    )


class LlmUsageStatus(StrictModel):
    """Current month LLM spend summary exposed by GET /api/v1/llm/usage."""

    month: str = Field(description="Year-month string (YYYY-MM).")
    provider: str = Field(description="Configured LLM provider (mock or vertex).")
    model: str = Field(description="Configured LLM model name.")
    monthly_budget_usd: float = Field(ge=0.0, description="Configured monthly cap in USD.")
    spent_usd: float = Field(ge=0.0, description="Estimated USD spent in the current month.")
    remaining_usd: float = Field(ge=0.0, description="Remaining USD budget in the current month.")
    budget_reached: bool = Field(description="True when monthly cap has been reached.")
    total_calls: int = Field(ge=0, description="Number of recorded real LLM calls this month.")


class ErrorDetail(StrictModel):
    """Field-level validation or domain error item."""

    field: str | None = Field(default=None, description="Dotted field path if applicable.")
    message: str = Field(description="Human-readable error explanation in PT-BR.")


class ErrorResponse(StrictModel):
    """Standard API error envelope."""

    code: str = Field(
        description="Machine-readable error code (e.g., validation_error, not_found)."
    )
    message: str = Field(description="Clear summary error message in PT-BR.")
    details: list[ErrorDetail] = Field(
        default_factory=list, description="Optional list of field-level details."
    )
    contract_version: str = Field(default=CONTRACT_VERSION, description="Contract semver.")
