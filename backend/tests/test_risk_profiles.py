from app.catalog import get_catalog
from app.contract import AlertKind, AlertSeverity, BrandTier, PsuSpecs, RiskTier, Slot, Store
from app.engine import allowed_stores_for_tier, check_risk, filter_by_risk


def test_zero_headache_blocks_white_label_and_non_national_warranty() -> None:
    cat = get_catalog()
    filtered = filter_by_risk(cat.all_parts(), RiskTier.ZERO_HEADACHE)
    assert len(filtered) > 0
    for part in filtered:
        assert part.brand_tier in {BrandTier.ESTABLISHED, BrandTier.PREMIUM}
        assert part.national_warranty is True
    assert Store.ALIEXPRESS not in allowed_stores_for_tier(RiskTier.ZERO_HEADACHE)


def test_balanced_restricts_critical_slots_and_psu_tier() -> None:
    cat = get_catalog()
    for slot in (Slot.PSU, Slot.MOTHERBOARD, Slot.STORAGE):
        filtered = filter_by_risk(cat.for_slot(slot), RiskTier.BALANCED)
        assert len(filtered) > 0
        for part in filtered:
            assert part.brand_tier in {BrandTier.ESTABLISHED, BrandTier.PREMIUM}
            if isinstance(part.specs, PsuSpecs):
                assert part.specs.quality_tier in {"A", "B"}


def test_max_performance_emits_risk_disclosure_warnings_for_xeon_kit() -> None:
    cat = get_catalog()
    build = {
        Slot.CASE: cat.get("case-mancer-goblin"),
        Slot.MOTHERBOARD: cat.get("mb-machinist-x99-mr9a"),
        Slot.CPU: cat.get("cpu-xeon-e5-2680-v4"),
        Slot.CPU_COOLER: cat.get("cooler-rise-mode-z4"),
        Slot.RAM: cat.get("ram-kllisre-16gb-ecc-ddr4"),
        Slot.STORAGE: cat.get("ssd-kingspec-512gb-nvme"),
        Slot.GPU: cat.get("gpu-rx-6600-8gb"),
        Slot.PSU: cat.get("psu-gamemax-gp550"),
    }
    clean_build = {s: p for s, p in build.items() if p is not None}
    alerts = check_risk(clean_build, RiskTier.MAX_PERFORMANCE)
    assert all(a.kind == AlertKind.RISK for a in alerts)
    assert not any(a.severity == AlertSeverity.CRITICAL for a in alerts)
    ids = {a.id for a in alerts}
    assert "risk_xeon_x99_platform" in ids
    assert "risk_psu_tier_c" in ids
    assert Store.ALIEXPRESS in allowed_stores_for_tier(RiskTier.MAX_PERFORMANCE)


def test_zero_headache_flags_critical_if_xeon_forced() -> None:
    cat = get_catalog()
    x99 = cat.get("mb-machinist-x99-mr9a")
    assert x99 is not None
    alerts = check_risk({Slot.MOTHERBOARD: x99}, RiskTier.ZERO_HEADACHE)
    assert any(a.severity == AlertSeverity.CRITICAL for a in alerts)
