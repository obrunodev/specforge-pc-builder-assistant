from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

from app.contract.enums import Slot


class StrictSpecsBase(BaseModel):
    """Base class for strict technical specifications per slot."""

    model_config = ConfigDict(extra="forbid")


class CaseSpecs(StrictSpecsBase):
    """Technical specifications for a PC case."""

    kind: Literal["case"] = Field(default="case", description="Slot discriminator for case specs.")
    form_factors: list[Literal["atx", "matx", "itx"]] = Field(
        min_length=1,
        description="Supported motherboard form factors.",
    )
    max_gpu_length_mm: int = Field(ge=150, le=500, description="Maximum GPU length in millimeters.")
    max_cooler_height_mm: int = Field(
        ge=60, le=220, description="Maximum air CPU cooler height in millimeters."
    )
    supported_radiators_mm: list[int] = Field(
        default_factory=list,
        description="Supported liquid cooler radiator lengths in millimeters (e.g., 240, 360).",
    )


class MotherboardSpecs(StrictSpecsBase):
    """Technical specifications for a motherboard."""

    kind: Literal["motherboard"] = Field(
        default="motherboard", description="Slot discriminator for motherboard specs."
    )
    socket: str = Field(
        min_length=2, description="CPU socket (e.g., AM4, AM5, LGA1700, LGA2011-3)."
    )
    chipset: str = Field(min_length=2, description="Motherboard chipset (e.g., B550, B650, X99).")
    form_factor: Literal["atx", "matx", "itx"] = Field(description="Physical motherboard size.")
    ram_type: Literal["DDR4", "DDR5"] = Field(description="Supported memory generation.")
    ram_slots: int = Field(ge=2, le=8, description="Number of DIMM memory slots.")
    max_ram_gb: int = Field(ge=32, le=512, description="Maximum supported memory capacity in GB.")
    m2_slots: int = Field(ge=0, le=6, description="Number of M.2 NVMe slots.")
    vrm_tier: Literal["entry", "mid", "high"] = Field(
        description="Power delivery (VRM) quality tier."
    )
    supported_cpu_generations: list[str] = Field(
        min_length=1, description="CPU generation identifiers supported natively or via BIOS."
    )
    bios_update_generations: list[str] = Field(
        default_factory=list,
        description="CPU generations that may require a BIOS update on older stock.",
    )
    ecc_registered_only: bool = Field(
        default=False,
        description="True for X99/server boards expecting ECC registered memory.",
    )


class CpuSpecs(StrictSpecsBase):
    """Technical specifications for a processor (CPU)."""

    kind: Literal["cpu"] = Field(default="cpu", description="Slot discriminator for CPU specs.")
    socket: str = Field(min_length=2, description="CPU socket identifier.")
    cores: int = Field(ge=2, le=64, description="Physical CPU core count.")
    threads: int = Field(ge=2, le=128, description="Logical thread count.")
    tdp_w: int = Field(ge=15, le=350, description="Thermal Design Power in watts.")
    integrated_gpu: bool = Field(description="Whether the CPU includes integrated graphics.")
    generation: str = Field(
        min_length=2, description="CPU generation identifier (e.g., ryzen_5000)."
    )
    single_core_score: int = Field(
        ge=10, le=200, description="Relative single-core performance score on SpecForge scale."
    )
    multi_core_score: int = Field(
        ge=10, le=200, description="Relative multi-core performance score on SpecForge scale."
    )
    requires_ecc_registered: bool = Field(
        default=False,
        description="True for Xeon server CPUs paired with ECC registered kits.",
    )


class CpuCoolerSpecs(StrictSpecsBase):
    """Technical specifications for a CPU cooler (air or liquid)."""

    kind: Literal["cpu_cooler"] = Field(
        default="cpu_cooler", description="Slot discriminator for CPU cooler specs."
    )
    cooler_type: Literal["air", "liquid"] = Field(
        description="Air tower/low-profile or AIO liquid."
    )
    max_tdp_w: int = Field(ge=45, le=400, description="Maximum rated thermal dissipation in watts.")
    height_mm: int | None = Field(
        default=None, ge=35, le=200, description="Air cooler height in millimeters."
    )
    radiator_mm: int | None = Field(
        default=None, ge=120, le=420, description="Liquid cooler radiator length in millimeters."
    )
    supported_sockets: list[str] = Field(
        min_length=1, description="List of compatible CPU sockets."
    )


class RamSpecs(StrictSpecsBase):
    """Technical specifications for system memory (RAM)."""

    kind: Literal["ram"] = Field(default="ram", description="Slot discriminator for RAM specs.")
    ram_type: Literal["DDR4", "DDR5"] = Field(description="Memory generation.")
    capacity_gb: int = Field(ge=8, le=256, description="Total kit capacity in GB.")
    sticks: int = Field(ge=1, le=8, description="Number of memory modules in the kit.")
    speed_mhz: int = Field(ge=2133, le=9000, description="Rated effective frequency in MT/s (MHz).")
    ecc_registered: bool = Field(
        default=False, description="True if the kit is ECC Registered server memory."
    )


class StorageSpecs(StrictSpecsBase):
    """Technical specifications for primary storage (SSD)."""

    kind: Literal["storage"] = Field(
        default="storage", description="Slot discriminator for storage specs."
    )
    interface: Literal["nvme_pcie3", "nvme_pcie4", "sata"] = Field(
        description="Storage bus interface."
    )
    capacity_gb: int = Field(ge=240, le=8000, description="Storage capacity in GB.")
    has_dram: bool = Field(description="Whether the SSD includes dedicated DRAM cache.")
    has_hmb: bool = Field(
        default=False, description="Whether the NVMe SSD supports Host Memory Buffer."
    )
    tbw: int = Field(ge=50, le=5000, description="Rated endurance in Terabytes Written (TBW).")


class GpuSpecs(StrictSpecsBase):
    """Technical specifications for a graphics card (GPU)."""

    kind: Literal["gpu"] = Field(default="gpu", description="Slot discriminator for GPU specs.")
    vram_gb: int = Field(ge=4, le=48, description="Dedicated video memory in GB.")
    tdp_w: int = Field(ge=50, le=600, description="Typical board power draw in watts.")
    length_mm: int = Field(ge=140, le=400, description="Physical card length in millimeters.")
    power_connectors: list[str] = Field(
        default_factory=list,
        description="Required PCIe power connectors (e.g., 8pin, 12vhpwr).",
    )
    performance_score: int = Field(
        ge=10, le=200, description="Relative GPU performance score on SpecForge scale."
    )


class PsuSpecs(StrictSpecsBase):
    """Technical specifications for a power supply unit (PSU)."""

    kind: Literal["psu"] = Field(default="psu", description="Slot discriminator for PSU specs.")
    wattage_w: int = Field(ge=350, le=1600, description="Continuous rated output wattage.")
    efficiency: str = Field(
        min_length=2, description="Efficiency certification (e.g., 80 Plus Bronze, 80 Plus Gold)."
    )
    quality_tier: Literal["A", "B", "C", "D"] = Field(
        description="Curated electrical/reliability tier (A=best, D=budget/avoid for mid+)."
    )
    modular: bool = Field(description="Whether power cables are modular.")
    pcie_8pin_count: int = Field(
        ge=0, le=8, description="Number of available 8-pin (6+2) PCIe GPU connectors."
    )
    has_12vhpwr: bool = Field(
        default=False, description="Whether the PSU natively provides a 12VHPWR / 12V-2x6 cable."
    )


PartSpecs = Annotated[
    CaseSpecs
    | MotherboardSpecs
    | CpuSpecs
    | CpuCoolerSpecs
    | RamSpecs
    | StorageSpecs
    | GpuSpecs
    | PsuSpecs,
    Field(discriminator="kind"),
]

SPECS_MODEL_BY_SLOT: dict[Slot, type[StrictSpecsBase]] = {
    Slot.CASE: CaseSpecs,
    Slot.MOTHERBOARD: MotherboardSpecs,
    Slot.CPU: CpuSpecs,
    Slot.CPU_COOLER: CpuCoolerSpecs,
    Slot.RAM: RamSpecs,
    Slot.STORAGE: StorageSpecs,
    Slot.GPU: GpuSpecs,
    Slot.PSU: PsuSpecs,
}
