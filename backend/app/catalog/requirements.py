import re
import unicodedata
from datetime import date
from functools import lru_cache
from pathlib import Path
from typing import Literal

import yaml
from pydantic import Field, ValidationError

from app.catalog.loader import DEFAULT_DATA_DIR, CatalogValidationError
from app.contract import Resolution, StrictModel


def normalize_query(text: str) -> str:
    """Normalize text for alias lookup: lowercase, strip accents, collapse punctuation/spaces."""
    decomposed = unicodedata.normalize("NFKD", text)
    ascii_text = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    cleaned = re.sub(r"[^a-z0-9]+", " ", ascii_text.lower()).strip()
    return cleaned


class RequirementTier(StrictModel):
    """Hardware requirement thresholds expressed on the shared SpecForge performance scale."""

    cpu_single: int = Field(ge=10, le=200)
    cpu_multi: int = Field(ge=10, le=200)
    gpu: int = Field(ge=0, le=200)
    ram_gb: int = Field(ge=4, le=128)
    vram_gb: int = Field(ge=0, le=48)
    storage_gb: int = Field(ge=5, le=500)
    requires_ssd: bool = True


class TargetRequirement(StrictModel):
    """Curated requirement profile for a game or software workload."""

    id: str = Field(min_length=2)
    name: str = Field(min_length=2)
    aliases: list[str] = Field(default_factory=list)
    category: Literal["game", "software"]
    workload_profile: Literal["cpu_bound", "gpu_bound", "balanced", "memory_heavy"]
    core_sensitivity: Literal["single_core", "multi_core", "balanced"]
    minimum: RequirementTier
    recommended: RequirementTier
    resolution_gpu_multipliers: dict[Resolution, float] = Field(
        default_factory=lambda: {
            Resolution.P1080: 1.0,
            Resolution.P1440: 1.25,
            Resolution.K4: 1.55,
        }
    )
    notes: str = Field(min_length=4)
    source: str = Field(min_length=3)
    last_reviewed: date


class RequirementsFile(StrictModel):
    """YAML file container for a category of requirements."""

    category: Literal["game", "software"]
    last_reviewed: date
    items: list[TargetRequirement] = Field(min_length=1)


class RequirementsCatalog:
    """Indexed lookup and normalized alias matching for games and software."""

    def __init__(self, items: list[TargetRequirement]) -> None:
        self._items = tuple(items)
        self._by_id: dict[str, TargetRequirement] = {item.id: item for item in items}
        self._alias_index: dict[str, TargetRequirement] = {}
        self._compact_alias_index: dict[str, TargetRequirement] = {}

        for item in items:
            keys = [item.id, item.name, *item.aliases]
            for raw_key in keys:
                norm = normalize_query(raw_key)
                if norm:
                    self._alias_index.setdefault(norm, item)
                    self._compact_alias_index.setdefault(norm.replace(" ", ""), item)

    def all_items(self) -> tuple[TargetRequirement, ...]:
        return self._items

    def games(self) -> list[TargetRequirement]:
        return [i for i in self._items if i.category == "game"]

    def software(self) -> list[TargetRequirement]:
        return [i for i in self._items if i.category == "software"]

    def get(self, target_id: str) -> TargetRequirement | None:
        return self._by_id.get(target_id)

    def match_target(self, query: str) -> TargetRequirement | None:
        """Match a single free-text query to a curated game/software entry."""
        norm = normalize_query(query)
        if not norm:
            return None
        if norm in self._alias_index:
            return self._alias_index[norm]
        compact = norm.replace(" ", "")
        if compact in self._compact_alias_index:
            return self._compact_alias_index[compact]
        # Substring fallback on normalized aliases (longest alias first to avoid false hits)
        for alias, item in sorted(
            self._alias_index.items(), key=lambda kv: len(kv[0]), reverse=True
        ):
            if len(alias) >= 4 and (norm in alias or alias in norm):
                return item
        return None

    def extract_targets_from_text(self, free_text: str) -> list[TargetRequirement]:
        """Extract all known games/software mentioned inside a free-text user sentence."""
        norm = f" {normalize_query(free_text)} "
        found: dict[str, TargetRequirement] = {}
        for alias, item in sorted(
            self._alias_index.items(), key=lambda kv: len(kv[0]), reverse=True
        ):
            if len(alias) < 2:
                continue
            if f" {alias} " in norm:
                found[item.id] = item
        return list(found.values())

    def search(self, query: str, limit: int = 10) -> list[TargetRequirement]:
        """Return ranked autocomplete suggestions matching a partial query."""
        norm = normalize_query(query)
        if not norm:
            return list(self._items[:limit])
        matches: list[TargetRequirement] = []
        seen: set[str] = set()
        for item in self._items:
            candidates = [normalize_query(item.name), *(normalize_query(a) for a in item.aliases)]
            if any(norm in c for c in candidates) and item.id not in seen:
                seen.add(item.id)
                matches.append(item)
            if len(matches) >= limit:
                break
        return matches


def load_requirements_from_dir(data_dir: Path = DEFAULT_DATA_DIR) -> RequirementsCatalog:
    """Load and validate games.yaml and software.yaml from backend/data/requirements/."""
    req_dir = data_dir / "requirements"
    items: list[TargetRequirement] = []
    seen_ids: set[str] = set()

    for filename in ("games.yaml", "software.yaml"):
        path = req_dir / filename
        if not path.exists():
            raise CatalogValidationError(f"Missing requirements YAML: {path}")
        try:
            raw = yaml.safe_load(path.read_text(encoding="utf-8"))
            parsed = RequirementsFile.model_validate(raw)
        except (yaml.YAMLError, ValidationError) as exc:
            raise CatalogValidationError(f"Invalid requirements file {filename}: {exc}") from exc

        for item in parsed.items:
            if item.id in seen_ids:
                raise CatalogValidationError(f"Duplicate requirement id '{item.id}' in {filename}")
            seen_ids.add(item.id)
            items.append(item)

    return RequirementsCatalog(items)


@lru_cache(maxsize=1)
def get_requirements_catalog() -> RequirementsCatalog:
    """Return cached validated requirements catalog."""
    return load_requirements_from_dir(DEFAULT_DATA_DIR)
