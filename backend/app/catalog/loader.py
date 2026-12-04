from functools import lru_cache
from pathlib import Path

import yaml
from pydantic import ValidationError

from app.catalog.models import (
    CatalogPart,
    PerformanceScaleConfig,
    PriceBandsConfig,
    SlotCatalogFile,
)
from app.contract import PriceBand, RiskTier, Slot
from app.core.config import BACKEND_ROOT

DEFAULT_DATA_DIR = BACKEND_ROOT / "data"


class CatalogValidationError(RuntimeError):
    """Raised when curated catalog YAML files fail schema or integrity validation."""


class PartsCatalog:
    """In-memory indexed view of all curated parts, performance scale, and price bands."""

    def __init__(
        self,
        parts_by_slot: dict[Slot, tuple[CatalogPart, ...]],
        performance_scale: PerformanceScaleConfig,
        price_bands: PriceBandsConfig,
    ) -> None:
        self.parts_by_slot = parts_by_slot
        self.performance_scale = performance_scale
        self.price_bands = price_bands
        self.parts_by_id: dict[str, CatalogPart] = {}
        for slot_parts in parts_by_slot.values():
            for part in slot_parts:
                self.parts_by_id[part.id] = part

    def all_parts(self) -> list[CatalogPart]:
        return list(self.parts_by_id.values())

    def get(self, part_id: str) -> CatalogPart | None:
        return self.parts_by_id.get(part_id)

    def for_slot(self, slot: Slot) -> tuple[CatalogPart, ...]:
        return self.parts_by_slot[slot]

    def filter_parts(
        self,
        slot: Slot,
        *,
        risk_tier: RiskTier | None = None,
        price_band: PriceBand | None = None,
    ) -> list[CatalogPart]:
        items = list(self.parts_by_slot[slot])
        if risk_tier is not None:
            items = [p for p in items if risk_tier in p.risk_tiers]
        if price_band is not None:
            items = [p for p in items if p.price_band == price_band]
        return items


def load_catalog_from_dir(data_dir: Path = DEFAULT_DATA_DIR) -> PartsCatalog:
    """Load and strictly validate all catalog YAML files from disk."""
    catalog_dir = data_dir / "catalog"
    parts_by_slot: dict[Slot, tuple[CatalogPart, ...]] = {}
    seen_ids: set[str] = set()

    for slot in Slot:
        path = catalog_dir / f"{slot.value}.yaml"
        if not path.exists():
            raise CatalogValidationError(f"Missing catalog YAML for slot '{slot.value}': {path}")
        try:
            raw = yaml.safe_load(path.read_text(encoding="utf-8"))
            parsed = SlotCatalogFile.model_validate(raw)
        except (yaml.YAMLError, ValidationError) as exc:
            raise CatalogValidationError(f"Invalid catalog file {path.name}: {exc}") from exc

        for part in parsed.parts:
            if part.id in seen_ids:
                raise CatalogValidationError(f"Duplicate part id '{part.id}' in {path.name}")
            seen_ids.add(part.id)
        parts_by_slot[slot] = tuple(parsed.parts)

    scale_path = data_dir / "performance_scale.yaml"
    bands_path = data_dir / "price_bands.yaml"
    try:
        scale = PerformanceScaleConfig.model_validate(
            yaml.safe_load(scale_path.read_text(encoding="utf-8"))
        )
        bands = PriceBandsConfig.model_validate(
            yaml.safe_load(bands_path.read_text(encoding="utf-8"))
        )
    except (OSError, yaml.YAMLError, ValidationError) as exc:
        raise CatalogValidationError(f"Invalid catalog metadata YAML: {exc}") from exc

    return PartsCatalog(
        parts_by_slot=parts_by_slot,
        performance_scale=scale,
        price_bands=bands,
    )


@lru_cache(maxsize=1)
def get_catalog() -> PartsCatalog:
    """Return cached validated parts catalog."""
    return load_catalog_from_dir(DEFAULT_DATA_DIR)
