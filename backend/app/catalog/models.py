from datetime import date

from pydantic import Field, model_validator

from app.contract import (
    SLOT_VARIANTS,
    BrandTier,
    Part,
    PartSpecs,
    PriceBand,
    RiskTier,
    Slot,
    Store,
    StrictModel,
    UseCase,
    VisualStyle,
)


class CatalogPart(StrictModel):
    """Curated catalog entry validated at startup and convertible to contract Part."""

    id: str = Field(min_length=2, description="Stable catalog part identifier.")
    slot: Slot = Field(description="Target PC component slot.")
    name: str = Field(min_length=2, description="Real hardware model name.")
    brand: str = Field(min_length=1, description="Brand or manufacturer name.")
    specs: PartSpecs = Field(description="Typed technical specs matching the slot.")
    price_band: PriceBand = Field(description="Relative price tier.")
    brand_tier: BrandTier = Field(description="Curated brand reliability tier.")
    national_warranty: bool = Field(description="True if covered by Brazilian national RMA.")
    sold_at: list[Store] = Field(min_length=1, description="Retailers where this part is listed.")
    risk_tiers: list[RiskTier] = Field(
        min_length=1, description="Risk profiles allowing this part."
    )
    visual_style: VisualStyle = Field(description="Default 3D visual descriptor.")
    search_query: str = Field(min_length=2, description="Normalized search query string.")
    notes: str = Field(default="", description="Curator notes, including risk disclosures.")
    last_reviewed: date = Field(description="Date of the last human curation review.")

    @model_validator(mode="after")
    def validate_consistency(self) -> "CatalogPart":
        if self.specs.kind != self.slot.value:
            raise ValueError(
                f"Part '{self.id}' specs kind '{self.specs.kind}' != slot '{self.slot.value}'."
            )
        if self.visual_style.variant not in SLOT_VARIANTS[self.slot]:
            raise ValueError(
                f"Part '{self.id}' has invalid visual_style.variant '{self.visual_style.variant}' "
                f"for slot '{self.slot.value}'."
            )
        return self

    def to_contract_part(self) -> Part:
        """Convert this curated catalog entry into the public API contract Part."""
        return Part(
            id=self.id,
            slot=self.slot,
            name=self.name,
            brand=self.brand,
            specs=self.specs,
            price_band=self.price_band,
            risk_tiers=list(self.risk_tiers),
            visual_style=self.visual_style,
            search_query=self.search_query,
        )


class SlotCatalogFile(StrictModel):
    """Schema for an individual backend/data/catalog/<slot>.yaml file."""

    slot: Slot
    last_reviewed: date
    parts: list[CatalogPart] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_slot_matches_parts(self) -> "SlotCatalogFile":
        for p in self.parts:
            if p.slot != self.slot:
                raise ValueError(
                    f"Part '{p.id}' has slot '{p.slot.value}' inside '{self.slot.value}.yaml'."
                )
        return self


class PerformanceReference(StrictModel):
    """Reference hardware anchor on the shared SpecForge relative performance scale."""

    id: str
    name: str
    category: str
    single_core_score: int | None = None
    multi_core_score: int | None = None
    gpu_score: int | None = None
    notes: str = ""


class PerformanceScaleConfig(StrictModel):
    """Schema for backend/data/performance_scale.yaml."""

    version: str
    last_reviewed: date
    baseline_description: str
    references: list[PerformanceReference] = Field(min_length=1)


class PriceBandDefinition(StrictModel):
    """Indicative BRL budget band entry."""

    id: PriceBand
    label: str
    min_brl: int = Field(ge=0)
    max_brl: int | None = None
    description: str


class PriceBandsConfig(StrictModel):
    """Schema for backend/data/price_bands.yaml."""

    last_reviewed: date
    bands: list[PriceBandDefinition] = Field(min_length=4, max_length=4)
    slot_weights_by_use_case: dict[UseCase, dict[Slot, float]]
