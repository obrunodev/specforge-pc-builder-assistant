import json
from pathlib import Path

import pytest

from app.catalog import get_catalog
from app.contract import AlertSeverity, BuildRecommendation, Part, Slot
from app.engine import check_compatibility, estimate_system_power_w, is_compatible

FIXTURES_DIR = Path(__file__).resolve().parents[2] / "contract" / "fixtures"


def _base_valid_build() -> dict[Slot, Part]:
    cat = get_catalog()
    ids = {
        Slot.CASE: "case-montech-air-903",
        Slot.MOTHERBOARD: "mb-msi-b550m-pro-vdh",
        Slot.CPU: "cpu-ryzen-5-5600",
        Slot.CPU_COOLER: "cooler-deepcool-ag400",
        Slot.RAM: "ram-kingston-fury-16gb-3200",
        Slot.STORAGE: "ssd-kingston-nv3-1tb",
        Slot.GPU: "gpu-rtx-4060-dual",
        Slot.PSU: "psu-msi-mag-a650bn",
    }
    return {slot: cat.get(pid).to_contract_part() for slot, pid in ids.items()}  # type: ignore[union-attr]


@pytest.mark.parametrize(
    "fixture_name",
    ["build_balanced.json", "build_max_performance.json", "build_zero_headache.json"],
)
def test_fixture_builds_pass_without_critical_alerts(fixture_name: str) -> None:
    raw = json.loads((FIXTURES_DIR / fixture_name).read_text(encoding="utf-8"))
    rec = BuildRecommendation.model_validate(raw)
    build_map = {bp.part.slot: bp.part for bp in rec.parts}
    alerts = check_compatibility(build_map)
    assert is_compatible(build_map), [a.id for a in alerts if a.severity == AlertSeverity.CRITICAL]


def test_socket_mismatch_emits_critical() -> None:
    cat = get_catalog()
    build = _base_valid_build()
    build[Slot.CPU] = cat.get("cpu-ryzen-7-7700").to_contract_part()  # type: ignore[union-attr]
    alerts = check_compatibility(build)
    assert not is_compatible(build)
    assert any(a.id == "compat_cpu_mb_socket" for a in alerts)


def test_bios_update_warning_on_a520_with_ryzen_5000() -> None:
    cat = get_catalog()
    build = _base_valid_build()
    build[Slot.MOTHERBOARD] = cat.get("mb-gigabyte-a520m-ds3h").to_contract_part()  # type: ignore[union-attr]
    alerts = check_compatibility(build)
    assert is_compatible(build)
    assert any(
        a.id == "compat_mb_bios_update" and a.severity == AlertSeverity.WARNING for a in alerts
    )


def test_ddr5_ram_on_ddr4_board_emits_critical() -> None:
    cat = get_catalog()
    build = _base_valid_build()
    build[Slot.RAM] = cat.get("ram-corsair-vengeance-32gb-ddr5").to_contract_part()  # type: ignore[union-attr]
    alerts = check_compatibility(build)
    assert not is_compatible(build)
    assert any(a.id == "compat_mb_ram_type" for a in alerts)


def test_atx_board_in_compact_matx_case_emits_critical() -> None:
    cat = get_catalog()
    build = _base_valid_build()
    build[Slot.CASE] = cat.get("case-pichau-apolo-compact").to_contract_part()  # type: ignore[union-attr]
    build[Slot.MOTHERBOARD] = cat.get("mb-asus-tuf-b650-plus").to_contract_part()  # type: ignore[union-attr]
    alerts = check_compatibility(build)
    assert any(a.id == "compat_case_mb_form_factor" for a in alerts)


def test_long_gpu_exceeding_case_clearance_emits_critical() -> None:
    cat = get_catalog()
    build = _base_valid_build()
    build[Slot.CASE] = cat.get("case-pichau-apolo-compact").to_contract_part()  # type: ignore[union-attr]
    build[Slot.GPU] = cat.get("gpu-rtx-4080-super-16gb").to_contract_part()  # type: ignore[union-attr]
    alerts = check_compatibility(build)
    assert any(a.id == "clearance_gpu_case_length" for a in alerts)


def test_radiator_360_in_240_only_case_emits_critical() -> None:
    cat = get_catalog()
    build = _base_valid_build()
    build[Slot.CASE] = cat.get("case-pichau-apolo-compact").to_contract_part()  # type: ignore[union-attr]
    build[Slot.CPU_COOLER] = cat.get("cooler-corsair-h150-360").to_contract_part()  # type: ignore[union-attr]
    alerts = check_compatibility(build)
    assert any(a.id == "clearance_radiator_case" for a in alerts)


def test_psu_insufficient_for_high_tdp_gpu_emits_critical() -> None:
    cat = get_catalog()
    build = _base_valid_build()
    build[Slot.CPU] = cat.get("cpu-ryzen-9-7900x").to_contract_part()  # type: ignore[union-attr]
    build[Slot.GPU] = cat.get("gpu-rtx-4080-super-16gb").to_contract_part()  # type: ignore[union-attr]
    build[Slot.PSU] = cat.get("psu-msi-mag-a550bn").to_contract_part()  # type: ignore[union-attr]
    assert estimate_system_power_w(build) == 590
    alerts = check_compatibility(build)
    assert any(a.id == "power_psu_wattage_insufficient" for a in alerts)


def test_cpu_without_igpu_and_no_gpu_emits_critical() -> None:
    build = _base_valid_build()
    del build[Slot.GPU]
    alerts = check_compatibility(build)
    assert any(a.id == "compat_no_video_output" for a in alerts)


def test_xeon_x99_requires_ecc_registered_ram() -> None:
    cat = get_catalog()
    build = _base_valid_build()
    build[Slot.MOTHERBOARD] = cat.get("mb-machinist-x99-mr9a").to_contract_part()  # type: ignore[union-attr]
    build[Slot.CPU] = cat.get("cpu-xeon-e5-2680-v4").to_contract_part()  # type: ignore[union-attr]
    # Non-ECC desktop RAM on X99 -> critical
    alerts = check_compatibility(build)
    assert any(a.id == "compat_xeon_requires_ecc" for a in alerts)

    # Switch to ECC RAM -> compatible!
    build[Slot.RAM] = cat.get("ram-kllisre-16gb-ecc-ddr4").to_contract_part()  # type: ignore[union-attr]
    alerts_ok = check_compatibility(build)
    assert is_compatible(build)
    assert any(a.id == "info_xeon_quad_channel" for a in alerts_ok)
