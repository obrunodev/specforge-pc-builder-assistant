import shutil
from pathlib import Path

import pytest

from app.catalog import (
    DEFAULT_DATA_DIR,
    CatalogValidationError,
    get_catalog,
    load_catalog_from_dir,
)
from app.contract import BrandTier, PriceBand, RiskTier, Slot


def test_catalog_loads_and_covers_all_slots_bands_and_risk_tiers() -> None:
    catalog = get_catalog()
    assert len(catalog.all_parts()) >= 64

    for slot in Slot:
        slot_parts = catalog.for_slot(slot)
        assert 8 <= len(slot_parts) <= 15, f"Slot {slot} has {len(slot_parts)} parts"

        for band in PriceBand:
            for tier in RiskTier:
                matches = catalog.filter_parts(slot, risk_tier=tier, price_band=band)
                assert len(matches) >= 1, (
                    f"Missing catalog coverage for slot={slot.value}, "
                    f"price_band={band.value}, risk_tier={tier.value}"
                )


def test_all_catalog_parts_convert_to_strict_contract_parts() -> None:
    catalog = get_catalog()
    for catalog_part in catalog.all_parts():
        contract_part = catalog_part.to_contract_part()
        assert contract_part.id == catalog_part.id
        assert contract_part.slot == catalog_part.slot


def test_max_performance_includes_xeon_and_white_label_with_risk_notes() -> None:
    catalog = get_catalog()
    xeon = catalog.get("cpu-xeon-e5-2680-v4")
    x99 = catalog.get("mb-machinist-x99-mr9a")
    assert xeon is not None and x99 is not None
    assert xeon.risk_tiers == [RiskTier.MAX_PERFORMANCE]
    assert x99.risk_tiers == [RiskTier.MAX_PERFORMANCE]

    white_labels = [p for p in catalog.all_parts() if p.brand_tier == BrandTier.WHITE_LABEL]
    assert len(white_labels) >= 4
    for part in white_labels:
        assert part.notes.strip(), f"White-label part {part.id} must document risk notes"


def test_invalid_catalog_yaml_raises_validation_error(tmp_path: Path) -> None:
    shutil.copytree(DEFAULT_DATA_DIR, tmp_path / "data")
    bad_file = tmp_path / "data" / "catalog" / "cpu.yaml"
    bad_file.write_text("slot: cpu\nlast_reviewed: 2026-12-04\nparts:\n  - id: broken\n")

    with pytest.raises(CatalogValidationError, match="cpu.yaml"):
        load_catalog_from_dir(tmp_path / "data")


def test_performance_scale_and_price_bands_loaded() -> None:
    catalog = get_catalog()
    assert len(catalog.performance_scale.references) >= 10
    assert {b.id for b in catalog.price_bands.bands} == set(PriceBand)
