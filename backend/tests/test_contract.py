import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from app.contract import (
    CONTRACT_VERSION,
    BuildIntake,
    BuildRecommendation,
    CpuSpecs,
    Part,
    PriceBand,
    RgbConfig,
    RgbMode,
    RiskTier,
    Slot,
    UseCase,
    VisualStyle,
)
from app.contract.export import EXPORTED_MODELS, export_schemas

REPO_ROOT = Path(__file__).resolve().parents[2]
FIXTURES_DIR = REPO_ROOT / "contract" / "fixtures"
SCHEMA_DIR = REPO_ROOT / "contract" / "schema"


@pytest.mark.parametrize(
    "fixture_name",
    [
        "build_balanced.json",
        "build_max_performance.json",
        "build_zero_headache.json",
        "build_critical_alerts.json",
    ],
)
def test_build_fixtures_validate_against_contract(fixture_name: str) -> None:
    raw = json.loads((FIXTURES_DIR / fixture_name).read_text(encoding="utf-8"))
    rec = BuildRecommendation.model_validate(raw)
    assert rec.contract_version == CONTRACT_VERSION
    assert len(rec.parts) == len(Slot)
    assert {bp.part.slot for bp in rec.parts} == set(Slot)


def test_intakes_fixture_validates_against_contract() -> None:
    raw = json.loads((FIXTURES_DIR / "intakes.json").read_text(encoding="utf-8"))
    assert len(raw) >= 3
    for item in raw:
        intake = BuildIntake.model_validate(item)
        assert intake.budget_brl is not None or intake.price_band is not None


def test_extra_fields_are_forbidden() -> None:
    with pytest.raises(ValidationError):
        BuildIntake.model_validate(
            {
                "budget_brl": 5000,
                "use_cases": ["gaming"],
                "unexpected_extra_field": "nope",
            }
        )


def test_intake_requires_budget_or_price_band() -> None:
    with pytest.raises(ValidationError):
        BuildIntake(use_cases=[UseCase.GAMING])


def test_invalid_variant_for_slot_is_rejected() -> None:
    with pytest.raises(ValidationError, match="Invalid visual_style.variant"):
        Part(
            id="cpu-invalid-variant",
            slot=Slot.CPU,
            name="Ryzen 5 5600",
            brand="AMD",
            specs=CpuSpecs(
                socket="AM4",
                cores=6,
                threads=12,
                tdp_w=65,
                integrated_gpu=False,
                generation="ryzen_5000",
                single_core_score=95,
                multi_core_score=88,
            ),
            price_band=PriceBand.MAINSTREAM,
            risk_tiers=[RiskTier.BALANCED],
            visual_style=VisualStyle(
                variant="triple_fan",
                primary_color="#1A2233",
                accent_color="#22D3EE",
                rgb=RgbConfig(enabled=False, mode=RgbMode.OFF),
            ),
            search_query="Ryzen 5 5600",
        )


def test_invalid_hex_color_is_rejected() -> None:
    with pytest.raises(ValidationError):
        VisualStyle(
            variant="standard",
            primary_color="not-a-hex",
            accent_color="#22D3EE",
            rgb=RgbConfig(enabled=False, mode=RgbMode.OFF),
        )


def test_build_missing_mandatory_slot_is_rejected() -> None:
    raw = json.loads((FIXTURES_DIR / "build_balanced.json").read_text(encoding="utf-8"))
    raw["parts"] = raw["parts"][:-1]
    with pytest.raises(ValidationError):
        BuildRecommendation.model_validate(raw)


def test_exported_schemas_exist_and_match_models(tmp_path: Path) -> None:
    exported = export_schemas(tmp_path)
    assert len(exported) == len(EXPORTED_MODELS)
    for name in EXPORTED_MODELS:
        repo_schema = SCHEMA_DIR / f"{name}.schema.json"
        assert repo_schema.exists(), f"Missing exported schema {repo_schema}"
        assert repo_schema.read_text(encoding="utf-8") == (
            tmp_path / f"{name}.schema.json"
        ).read_text(encoding="utf-8")
