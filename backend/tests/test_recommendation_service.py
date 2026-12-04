import json
from pathlib import Path

import pytest

from app.ai import MockProvider, RecommendationService
from app.contract import (
    CANONICAL_ASSEMBLY_ORDER,
    BuildIntake,
    BuildRecommendation,
    MascotState,
    Resolution,
    RiskTier,
    Store,
    UseCase,
)

REPO_ROOT = Path(__file__).resolve().parents[2]
FIXTURES_DIR = REPO_ROOT / "contract" / "fixtures"
SCHEMA_PATH = REPO_ROOT / "contract" / "schema" / "build_recommendation.schema.json"


def test_recommendation_service_works_for_all_fixture_intakes() -> None:
    service = RecommendationService(provider=MockProvider())
    raw_intakes = json.loads((FIXTURES_DIR / "intakes.json").read_text(encoding="utf-8"))

    for item in raw_intakes:
        intake = BuildIntake.model_validate(item)
        rec = service.recommend(intake)

        # Canonical 8 slots in assembly order 1..8
        assert [bp.part.slot for bp in rec.parts] == list(CANONICAL_ASSEMBLY_ORDER)
        assert [bp.assembly_order for bp in rec.parts] == [1, 2, 3, 4, 5, 6, 7, 8]
        for bp in rec.parts:
            assert bp.reason.strip()
            assert len(bp.search_links) >= 1
            if rec.risk_tier == RiskTier.ZERO_HEADACHE:
                assert all(link.store != Store.ALIEXPRESS for link in bp.search_links)

        # Mascot cues end with completed
        assert len(rec.assistant.cues) == 9
        assert rec.assistant.cues[-1].state == MascotState.COMPLETED

        # Re-validates cleanly via JSON round-trip against strict contract
        dumped = json.loads(rec.model_dump_json())
        BuildRecommendation.model_validate(dumped)
        schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
        for required_key in schema["required"]:
            assert required_key in dumped


def test_max_performance_risk_alerts_trigger_warning_risk_cues_on_right_slot() -> None:
    service = RecommendationService(provider=MockProvider())
    intake = BuildIntake(
        budget_brl=3000,
        use_cases=[UseCase.GAMING],
        targets=["gta_v"],
        resolution=Resolution.P1080,
        risk_tier=RiskTier.MAX_PERFORMANCE,
    )
    rec = service.recommend(intake)
    warning_slots = {
        slot
        for alert in rec.alerts
        if alert.severity in {"warning", "critical"} or alert.kind == "risk"
        for slot in alert.related_slots
    }
    cue_by_slot = {c.at_slot: c for c in rec.assistant.cues if c.at_slot is not None}
    for slot in warning_slots:
        assert cue_by_slot[slot].state == MascotState.WARNING_RISK


def test_failing_llm_provider_degrades_gracefully_with_ai_fallback_true() -> None:
    class ExplodingProvider:
        def interpret_intake(self, free_text: str, options):  # type: ignore[no-untyped-def]
            raise RuntimeError("Vertex unavailable")

        def select_and_explain(self, intake, candidates):  # type: ignore[no-untyped-def]
            raise RuntimeError("Vertex unavailable")

    service = RecommendationService(provider=ExplodingProvider())
    intake = BuildIntake(
        budget_brl=5000,
        use_cases=[UseCase.GAMING],
        free_text="Quero jogar CS2 em 1080p",
    )
    rec = service.recommend(intake)
    assert rec.ai_fallback is True
    assert len(rec.parts) == 8


@pytest.mark.parametrize("tier", list(RiskTier))
def test_recommendation_across_all_three_risk_tiers(tier: RiskTier) -> None:
    service = RecommendationService(provider=MockProvider())
    intake = BuildIntake(
        budget_brl=6000,
        use_cases=[UseCase.GAMING],
        targets=["cs2"],
        resolution=Resolution.P1080,
        risk_tier=tier,
    )
    rec = service.recommend(intake)
    assert rec.risk_tier == tier
    assert len(rec.parts) == 8
