import re

from app.catalog import get_catalog
from app.contract import (
    BuildIntake,
    Part,
    RequirementFitStatus,
    Resolution,
    Slot,
    UseCase,
)
from app.engine import analyze_build_bottlenecks


def _build_from_ids(ids: dict[Slot, str]) -> dict[Slot, Part]:
    cat = get_catalog()
    return {slot: cat.get(pid).to_contract_part() for slot, pid in ids.items()}  # type: ignore[union-attr]


def test_balanced_1080p_build_has_no_bottleneck_warning() -> None:
    build = _build_from_ids(
        {
            Slot.CASE: "case-montech-air-903",
            Slot.MOTHERBOARD: "mb-msi-b550m-pro-vdh",
            Slot.CPU: "cpu-ryzen-5-5600",
            Slot.CPU_COOLER: "cooler-deepcool-ag400",
            Slot.RAM: "ram-kingston-fury-16gb-3200",
            Slot.STORAGE: "ssd-kingston-nv3-1tb",
            Slot.GPU: "gpu-rtx-4060-dual",
            Slot.PSU: "psu-msi-mag-a650bn",
        }
    )
    intake = BuildIntake(
        budget_brl=5200,
        use_cases=[UseCase.GAMING],
        targets=["cs2", "cyberpunk_2077"],
        resolution=Resolution.P1080,
        target_fps=144,
    )
    result = analyze_build_bottlenecks(build, intake)
    assert not any(a.id == "bottleneck_cpu_1080p" for a in result.alerts)
    fits = {f.target_id: f for f in result.requirement_fits}
    assert fits["cs2"].status == RequirementFitStatus.EXCEEDS
    assert fits["cyberpunk_2077"].status in {
        RequirementFitStatus.MEETS_RECOMMENDED,
        RequirementFitStatus.EXCEEDS,
    }
    # Ensure no text promises exact FPS numbers
    for text in [result.bottleneck_summary, *(f.notes for f in result.requirement_fits)]:
        assert not re.search(r"\b\d+\s*fps\b", text, re.IGNORECASE)


def test_weak_cpu_with_strong_gpu_in_1080p_competitive_triggers_bottleneck_alert() -> None:
    build = _build_from_ids(
        {
            Slot.CASE: "case-corsair-5000d-airflow",
            Slot.MOTHERBOARD: "mb-machinist-x99-mr9a",
            Slot.CPU: "cpu-xeon-e5-2680-v4",
            Slot.CPU_COOLER: "cooler-deepcool-ag400",
            Slot.RAM: "ram-kllisre-16gb-ecc-ddr4",
            Slot.STORAGE: "ssd-kingston-nv3-1tb",
            Slot.GPU: "gpu-rtx-4080-super-16gb",
            Slot.PSU: "psu-corsair-rm850x",
        }
    )
    intake = BuildIntake(
        budget_brl=8000,
        use_cases=[UseCase.GAMING],
        targets=["cs2"],
        resolution=Resolution.P1080,
        target_fps=240,
    )
    result = analyze_build_bottlenecks(build, intake)
    assert any(a.id == "bottleneck_cpu_1080p" for a in result.alerts)


def test_entry_gpu_for_alan_wake_4k_reports_below_minimum_and_vram_warning() -> None:
    build = _build_from_ids(
        {
            Slot.CASE: "case-deepcool-cc360",
            Slot.MOTHERBOARD: "mb-asus-rog-strix-b650e-f",
            Slot.CPU: "cpu-ryzen-5-7600",
            Slot.CPU_COOLER: "cooler-deepcool-ag400",
            Slot.RAM: "ram-kingston-fury-16gb-ddr5",
            Slot.STORAGE: "ssd-wd-green-sn350-500gb",
            Slot.GPU: "gpu-rtx-3050-6gb-single",
            Slot.PSU: "psu-msi-mag-a550bn",
        }
    )
    intake = BuildIntake(
        budget_brl=4500,
        use_cases=[UseCase.GAMING, UseCase.CONTENT_CREATION],
        targets=["alan_wake_2"],
        resolution=Resolution.K4,
    )
    result = analyze_build_bottlenecks(build, intake)
    alert_ids = {a.id for a in result.alerts}
    assert "bottleneck_gpu_4k" in alert_ids
    assert "bottleneck_vram_high_res" in alert_ids
    assert "bottleneck_budget_imbalance" in alert_ids
    assert "bottleneck_ram_workstation" in alert_ids
    assert result.requirement_fits[0].status == RequirementFitStatus.BELOW_MINIMUM
