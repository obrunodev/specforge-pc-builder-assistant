import time

import pytest

from app.contract import (
    AlertSeverity,
    BuildIntake,
    BuildPreferences,
    PriceBand,
    Resolution,
    RiskTier,
    Slot,
    UseCase,
)
from app.engine import (
    generate_candidates,
    is_compatible,
    is_part_allowed_for_risk,
    resolve_price_band,
)


@pytest.mark.parametrize("band", list(PriceBand))
@pytest.mark.parametrize("tier", list(RiskTier))
def test_generate_candidates_produces_valid_compatible_builds_across_all_cells(
    band: PriceBand, tier: RiskTier
) -> None:
    intake = BuildIntake(
        price_band=band,
        use_cases=[UseCase.GAMING],
        targets=["cs2", "cyberpunk_2077"],
        resolution=Resolution.P1080
        if band in {PriceBand.ENTRY, PriceBand.MAINSTREAM}
        else Resolution.P1440,
        risk_tier=tier,
    )
    t0 = time.perf_counter()
    result = generate_candidates(intake)
    elapsed_ms = (time.perf_counter() - t0) * 1000

    assert elapsed_ms < 200, f"Candidate generation took {elapsed_ms:.1f} ms (> 200ms budget)"
    assert result.price_band == band
    assert 1 <= len(result.candidates) <= 3

    for cand in result.candidates:
        assert set(cand.parts.keys()) == set(Slot)
        assert is_compatible(cand.parts)
        assert not any(a.severity == AlertSeverity.CRITICAL for a in cand.alerts)
        for part in cand.parts.values():
            assert is_part_allowed_for_risk(part, tier)
        assert set(cand.part_reasons.keys()) == set(Slot)


def test_impossible_target_on_entry_budget_still_returns_closest_build_with_warning() -> None:
    intake = BuildIntake(
        budget_brl=2600,
        use_cases=[UseCase.GAMING],
        targets=["alan_wake_2"],
        resolution=Resolution.K4,
        risk_tier=RiskTier.ZERO_HEADACHE,
        preferences=BuildPreferences(
            avoid_brands=["ASUS", "MSI", "Gigabyte", "ASRock", "Sapphire", "XFX"]
        ),
    )
    assert resolve_price_band(intake) == PriceBand.ENTRY
    result = generate_candidates(intake)
    assert len(result.candidates) >= 1
    top = result.candidates[0]
    assert any(a.severity in {AlertSeverity.WARNING, AlertSeverity.INFO} for a in top.alerts)
    assert any(a.suggestion for a in top.alerts)
