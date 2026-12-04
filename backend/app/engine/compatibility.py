"""Pure deterministic PC hardware compatibility rules (zero DB, zero network, zero LLM)."""

from collections.abc import Mapping

from app.catalog.models import CatalogPart
from app.contract import (
    Alert,
    AlertKind,
    AlertSeverity,
    CaseSpecs,
    CpuCoolerSpecs,
    CpuSpecs,
    GpuSpecs,
    MotherboardSpecs,
    Part,
    PsuSpecs,
    RamSpecs,
    Slot,
    StorageSpecs,
)

BuildMap = Mapping[Slot, Part | CatalogPart]

PLATFORM_BASE_OVERHEAD_W = 100
PSU_CRITICAL_MULTIPLIER = 1.15
PSU_RECOMMENDED_MULTIPLIER = 1.30


def estimate_system_power_w(build: BuildMap) -> int:
    """Estimate peak system power draw in watts.

    Formula: CPU TDP + GPU TDP + 100 W platform overhead (motherboard, RAM, SSD, fans, VRM losses).
    """
    cpu = build.get(Slot.CPU)
    gpu = build.get(Slot.GPU)
    cpu_tdp = cpu.specs.tdp_w if cpu and isinstance(cpu.specs, CpuSpecs) else 0
    gpu_tdp = gpu.specs.tdp_w if gpu and isinstance(gpu.specs, GpuSpecs) else 0
    return cpu_tdp + gpu_tdp + PLATFORM_BASE_OVERHEAD_W


def check_compatibility(build: BuildMap) -> list[Alert]:
    """Validate physical, electrical, and platform compatibility across all slots."""
    alerts: list[Alert] = []

    case = build.get(Slot.CASE)
    mb = build.get(Slot.MOTHERBOARD)
    cpu = build.get(Slot.CPU)
    cooler = build.get(Slot.CPU_COOLER)
    ram = build.get(Slot.RAM)
    storage = build.get(Slot.STORAGE)
    gpu = build.get(Slot.GPU)
    psu = build.get(Slot.PSU)

    case_specs = case.specs if case and isinstance(case.specs, CaseSpecs) else None
    mb_specs = mb.specs if mb and isinstance(mb.specs, MotherboardSpecs) else None
    cpu_specs = cpu.specs if cpu and isinstance(cpu.specs, CpuSpecs) else None
    cooler_specs = cooler.specs if cooler and isinstance(cooler.specs, CpuCoolerSpecs) else None
    ram_specs = ram.specs if ram and isinstance(ram.specs, RamSpecs) else None
    storage_specs = storage.specs if storage and isinstance(storage.specs, StorageSpecs) else None
    gpu_specs = gpu.specs if gpu and isinstance(gpu.specs, GpuSpecs) else None
    psu_specs = psu.specs if psu and isinstance(psu.specs, PsuSpecs) else None

    # 1. CPU <-> Motherboard
    if cpu and mb and cpu_specs and mb_specs:
        if cpu_specs.socket != mb_specs.socket:
            alerts.append(
                Alert(
                    id="compat_cpu_mb_socket",
                    kind=AlertKind.COMPATIBILITY,
                    severity=AlertSeverity.CRITICAL,
                    title="Soquete incompatível entre processador e placa-mãe",
                    message=(
                        f"O processador {cpu.name} usa soquete {cpu_specs.socket}, mas a placa-mãe "
                        f"{mb.name} usa soquete {mb_specs.socket}."
                    ),
                    related_slots=[Slot.CPU, Slot.MOTHERBOARD],
                    suggestion=f"Escolha uma placa-mãe com soquete {cpu_specs.socket}.",
                )
            )
        elif cpu_specs.generation not in mb_specs.supported_cpu_generations:
            alerts.append(
                Alert(
                    id="compat_cpu_mb_generation",
                    kind=AlertKind.COMPATIBILITY,
                    severity=AlertSeverity.CRITICAL,
                    title="Chipset não suporta esta geração de processador",
                    message=(
                        f"A placa-mãe {mb.name} ({mb_specs.chipset}) não oferece suporte "
                        f"para a geração {cpu_specs.generation} do {cpu.name}."
                    ),
                    related_slots=[Slot.CPU, Slot.MOTHERBOARD],
                    suggestion="Troque por uma placa-mãe com chipset compatível com esta geração.",
                )
            )
        elif cpu_specs.generation in mb_specs.bios_update_generations:
            alerts.append(
                Alert(
                    id="compat_mb_bios_update",
                    kind=AlertKind.COMPATIBILITY,
                    severity=AlertSeverity.WARNING,
                    title="Placa-mãe pode exigir atualização de BIOS",
                    message=(
                        f"Lotes antigos da {mb.name} podem precisar de atualização de BIOS "
                        f"para reconhecer o {cpu.name}."
                    ),
                    related_slots=[Slot.MOTHERBOARD, Slot.CPU],
                    suggestion=(
                        "Confirme na loja se a placa já vem com BIOS atualizada ou escolha um "
                        "modelo com botão BIOS Flashback."
                    ),
                )
            )

    # 2. Motherboard <-> RAM + Xeon/X99 ECC rules
    if mb and ram and mb_specs and ram_specs:
        if ram_specs.ram_type != mb_specs.ram_type:
            alerts.append(
                Alert(
                    id="compat_mb_ram_type",
                    kind=AlertKind.COMPATIBILITY,
                    severity=AlertSeverity.CRITICAL,
                    title="Geração de memória incompatível com a placa-mãe",
                    message=(
                        f"A placa-mãe {mb.name} aceita {mb_specs.ram_type}, mas a memória "
                        f"{ram.name} é {ram_specs.ram_type}."
                    ),
                    related_slots=[Slot.MOTHERBOARD, Slot.RAM],
                    suggestion=f"Selecione um kit de memória {mb_specs.ram_type}.",
                )
            )
        if ram_specs.sticks > mb_specs.ram_slots:
            alerts.append(
                Alert(
                    id="compat_mb_ram_slots",
                    kind=AlertKind.COMPATIBILITY,
                    severity=AlertSeverity.CRITICAL,
                    title="Mais módulos de RAM do que slots disponíveis",
                    message=(
                        f"O kit {ram.name} possui {ram_specs.sticks} módulos, mas a placa-mãe "
                        f"{mb.name} tem apenas {mb_specs.ram_slots} slots."
                    ),
                    related_slots=[Slot.RAM, Slot.MOTHERBOARD],
                    suggestion=f"Escolha um kit com até {mb_specs.ram_slots} pentes.",
                )
            )
        if ram_specs.capacity_gb > mb_specs.max_ram_gb:
            alerts.append(
                Alert(
                    id="compat_mb_ram_max_capacity",
                    kind=AlertKind.COMPATIBILITY,
                    severity=AlertSeverity.CRITICAL,
                    title="Capacidade de RAM excede o limite da placa-mãe",
                    message=(
                        f"Os {ram_specs.capacity_gb} GB de RAM superam o máximo de "
                        f"{mb_specs.max_ram_gb} GB suportado pela {mb.name}."
                    ),
                    related_slots=[Slot.RAM, Slot.MOTHERBOARD],
                    suggestion=f"Reduza o kit para até {mb_specs.max_ram_gb} GB ou troque a placa.",
                )
            )

        requires_ecc = mb_specs.ecc_registered_only or (
            cpu_specs is not None and cpu_specs.requires_ecc_registered
        )
        if requires_ecc and not ram_specs.ecc_registered:
            alerts.append(
                Alert(
                    id="compat_xeon_requires_ecc",
                    kind=AlertKind.COMPATIBILITY,
                    severity=AlertSeverity.CRITICAL,
                    title="Plataforma Xeon/X99 exige memória ECC registrada",
                    message=(
                        f"A placa {mb.name} com kit Xeon espera módulos DDR4 ECC registrados, "
                        f"mas {ram.name} é memória desktop comum."
                    ),
                    related_slots=[Slot.MOTHERBOARD, Slot.CPU, Slot.RAM],
                    suggestion="Use um kit DDR4 ECC REG específico para placas X99.",
                )
            )
        elif not requires_ecc and ram_specs.ecc_registered:
            alerts.append(
                Alert(
                    id="compat_consumer_mb_ecc_ram",
                    kind=AlertKind.COMPATIBILITY,
                    severity=AlertSeverity.CRITICAL,
                    title="Memória ECC registrada não funciona em placas desktop comuns",
                    message=(
                        f"A memória {ram.name} é ECC registrada (servidor), incompatível com "
                        f"a placa desktop {mb.name}."
                    ),
                    related_slots=[Slot.RAM, Slot.MOTHERBOARD],
                    suggestion="Troque por memória DDR4/DDR5 convencional (non-ECC).",
                )
            )
        elif requires_ecc and ram_specs.sticks < 4:
            alerts.append(
                Alert(
                    id="info_xeon_quad_channel",
                    kind=AlertKind.COMPATIBILITY,
                    severity=AlertSeverity.INFO,
                    title="Plataforma X99 suporta quad-channel",
                    message=(
                        "O kit atual usa 2 módulos; a placa X99 permite instalar 4 pentes "
                        "idênticos no futuro para extrair largura de banda quad-channel."
                    ),
                    related_slots=[Slot.RAM, Slot.MOTHERBOARD],
                    suggestion="Opcionalmente, adicione mais 2 pentes idênticos no futuro.",
                )
            )

    # 3. Motherboard <-> Case form factor
    if (
        mb
        and case
        and mb_specs
        and case_specs
        and mb_specs.form_factor not in case_specs.form_factors
    ):
        alerts.append(
            Alert(
                id="compat_case_mb_form_factor",
                kind=AlertKind.CLEARANCE,
                severity=AlertSeverity.CRITICAL,
                title="Placa-mãe não cabe no formato do gabinete",
                message=(
                    f"A placa-mãe {mb.name} é formato {mb_specs.form_factor.upper()}, mas o "
                    f"gabinete {case.name} suporta apenas "
                    f"{', '.join(f.upper() for f in case_specs.form_factors)}."
                ),
                related_slots=[Slot.MOTHERBOARD, Slot.CASE],
                suggestion="Escolha um gabinete mid-tower com suporte ao formato ATX.",
            )
        )

    # 4. GPU <-> Case length & GPU <-> PSU connectors
    if (
        gpu
        and case
        and gpu_specs
        and case_specs
        and gpu_specs.length_mm > case_specs.max_gpu_length_mm
    ):
        alerts.append(
            Alert(
                id="clearance_gpu_case_length",
                kind=AlertKind.CLEARANCE,
                severity=AlertSeverity.CRITICAL,
                title="Comprimento da placa de vídeo excede o gabinete",
                message=(
                    f"A {gpu.name} mede {gpu_specs.length_mm} mm, acima do limite de "
                    f"{case_specs.max_gpu_length_mm} mm do gabinete {case.name}."
                ),
                related_slots=[Slot.GPU, Slot.CASE],
                suggestion=(
                    f"Escolha um gabinete com espaço livre acima de {gpu_specs.length_mm} mm "
                    "ou uma placa dual-fan mais curta."
                ),
            )
        )

    if gpu and psu and gpu_specs and psu_specs:
        needed_8pin = sum(1 for c in gpu_specs.power_connectors if c == "8pin")
        needs_12vhpwr = any(c == "12vhpwr" for c in gpu_specs.power_connectors)
        if needed_8pin > psu_specs.pcie_8pin_count:
            alerts.append(
                Alert(
                    id="power_psu_missing_8pin",
                    kind=AlertKind.POWER,
                    severity=AlertSeverity.CRITICAL,
                    title="Fonte sem conectores PCIe 8 pinos suficientes",
                    message=(
                        f"A {gpu.name} pede {needed_8pin} conectores PCIe de 8 pinos, mas a fonte "
                        f"{psu.name} oferece apenas {psu_specs.pcie_8pin_count}."
                    ),
                    related_slots=[Slot.GPU, Slot.PSU],
                    suggestion=f"Selecione uma fonte com ao menos {needed_8pin} conectores PCIe.",
                )
            )
        if needs_12vhpwr and not psu_specs.has_12vhpwr:
            if psu_specs.pcie_8pin_count < 2:
                alerts.append(
                    Alert(
                        id="power_psu_missing_12vhpwr_critical",
                        kind=AlertKind.POWER,
                        severity=AlertSeverity.CRITICAL,
                        title="Fonte sem suporte 12VHPWR nem cabos para adaptador",
                        message=(
                            f"A {gpu.name} utiliza conector 12VHPWR e a fonte {psu.name} não tem "
                            "cabo nativo nem conectores de 8 pinos suficientes para o adaptador."
                        ),
                        related_slots=[Slot.GPU, Slot.PSU],
                        suggestion="Troque para uma fonte ATX 3.0 com cabo 12VHPWR nativo.",
                    )
                )
            else:
                alerts.append(
                    Alert(
                        id="power_psu_12vhpwr_adapter",
                        kind=AlertKind.POWER,
                        severity=AlertSeverity.WARNING,
                        title="Placa usa 12VHPWR via adaptador",
                        message=(
                            f"A fonte {psu.name} não possui cabo 12VHPWR nativo e dependerá do "
                            f"adaptador que acompanha a {gpu.name}."
                        ),
                        related_slots=[Slot.GPU, Slot.PSU],
                        suggestion="Para instalação mais limpa, prefira uma fonte ATX 3.0 nativa.",
                    )
                )

    # 5. Cooler <-> CPU socket and TDP
    if cooler and cpu and cooler_specs and cpu_specs:
        if cpu_specs.socket not in cooler_specs.supported_sockets:
            alerts.append(
                Alert(
                    id="compat_cooler_cpu_socket",
                    kind=AlertKind.COMPATIBILITY,
                    severity=AlertSeverity.CRITICAL,
                    title="Cooler incompatível com o soquete do processador",
                    message=(
                        f"O cooler {cooler.name} não lista suporte ao soquete {cpu_specs.socket} "
                        f"do processador {cpu.name}."
                    ),
                    related_slots=[Slot.CPU_COOLER, Slot.CPU],
                    suggestion=(
                        f"Escolha um cooler com suporte nativo ao soquete {cpu_specs.socket}."
                    ),
                )
            )
        if cooler_specs.max_tdp_w < cpu_specs.tdp_w:
            alerts.append(
                Alert(
                    id="compat_cooler_tdp_insufficient",
                    kind=AlertKind.COMPATIBILITY,
                    severity=AlertSeverity.CRITICAL,
                    title="Cooler abaixo da dissipação térmica necessária",
                    message=(
                        f"O cooler {cooler.name} dissipa até {cooler_specs.max_tdp_w} W, abaixo "
                        f"do TDP de {cpu_specs.tdp_w} W do {cpu.name}."
                    ),
                    related_slots=[Slot.CPU_COOLER, Slot.CPU],
                    suggestion="Escolha um air cooler torre dupla ou water cooler de 240/360 mm.",
                )
            )
        elif cooler_specs.max_tdp_w < int(cpu_specs.tdp_w * 1.2):
            alerts.append(
                Alert(
                    id="compat_cooler_tdp_tight",
                    kind=AlertKind.COMPATIBILITY,
                    severity=AlertSeverity.WARNING,
                    title="Margem térmica justa no cooler",
                    message=(
                        f"O {cooler.name} ({cooler_specs.max_tdp_w} W) atende ao {cpu.name} "
                        f"({cpu_specs.tdp_w} W), mas com pouca folga em cargas longas."
                    ),
                    related_slots=[Slot.CPU_COOLER, Slot.CPU],
                    suggestion="Um cooler com maior capacidade reduzirá ruído e temperatura.",
                )
            )

    # 6. Cooler <-> Case height or radiator
    if cooler and case and cooler_specs and case_specs:
        if (
            cooler_specs.cooler_type == "air"
            and cooler_specs.height_mm is not None
            and cooler_specs.height_mm > case_specs.max_cooler_height_mm
        ):
            alerts.append(
                Alert(
                    id="clearance_air_cooler_case",
                    kind=AlertKind.CLEARANCE,
                    severity=AlertSeverity.CRITICAL,
                    title="Cooler a ar alto demais para o gabinete",
                    message=(
                        f"O cooler {cooler.name} tem {cooler_specs.height_mm} mm de altura, "
                        f"acima do limite de {case_specs.max_cooler_height_mm} mm do "
                        f"gabinete {case.name}."
                    ),
                    related_slots=[Slot.CPU_COOLER, Slot.CASE],
                    suggestion="Troque para um cooler mais baixo ou um gabinete mais largo.",
                )
            )
        if (
            cooler_specs.cooler_type == "liquid"
            and cooler_specs.radiator_mm is not None
            and cooler_specs.radiator_mm not in case_specs.supported_radiators_mm
        ):
            alerts.append(
                Alert(
                    id="clearance_radiator_case",
                    kind=AlertKind.CLEARANCE,
                    severity=AlertSeverity.CRITICAL,
                    title="Radiador do water cooler não cabe no gabinete",
                    message=(
                        f"O radiador de {cooler_specs.radiator_mm} mm do {cooler.name} não é "
                        f"suportado pelo gabinete {case.name} "
                        f"(suporta: {case_specs.supported_radiators_mm or 'nenhum'})."
                    ),
                    related_slots=[Slot.CPU_COOLER, Slot.CASE],
                    suggestion="Use um water cooler de 240 mm, air cooler torre ou gabinete maior.",
                )
            )

    # 7. PSU wattage vs estimated peak draw
    if psu and psu_specs:
        estimated_w = estimate_system_power_w(build)
        min_critical = int(estimated_w * PSU_CRITICAL_MULTIPLIER)
        min_recommended = int(estimated_w * PSU_RECOMMENDED_MULTIPLIER)
        if psu_specs.wattage_w < min_critical:
            alerts.append(
                Alert(
                    id="power_psu_wattage_insufficient",
                    kind=AlertKind.POWER,
                    severity=AlertSeverity.CRITICAL,
                    title="Fonte subdimensionada para o consumo estimado",
                    message=(
                        f"O consumo estimado do conjunto é de ~{estimated_w} W (recomendado "
                        f"≥ {min_recommended} W), mas a fonte {psu.name} fornece apenas "
                        f"{psu_specs.wattage_w} W."
                    ),
                    related_slots=[Slot.PSU, Slot.GPU, Slot.CPU],
                    suggestion=f"Escolha uma fonte confiável de pelo menos {min_recommended} W.",
                )
            )
        elif psu_specs.wattage_w < min_recommended:
            alerts.append(
                Alert(
                    id="power_psu_headroom_tight",
                    kind=AlertKind.POWER,
                    severity=AlertSeverity.WARNING,
                    title="Margem de folga energética justa na fonte",
                    message=(
                        f"A fonte {psu.name} ({psu_specs.wattage_w} W) liga o sistema "
                        f"(~{estimated_w} W estimados), mas deixa pouca reserva para upgrades."
                    ),
                    related_slots=[Slot.PSU],
                    suggestion=(
                        f"Prefira uma fonte de {min_recommended} W ou superior para mais folga."
                    ),
                )
            )

    # 8. Video output check (CPU without iGPU + missing GPU)
    if cpu and cpu_specs and not cpu_specs.integrated_gpu and gpu is None:
        alerts.append(
            Alert(
                id="compat_no_video_output",
                kind=AlertKind.COMPATIBILITY,
                severity=AlertSeverity.CRITICAL,
                title="Sistema sem saída de vídeo",
                message=(
                    f"O processador {cpu.name} não possui vídeo integrado e nenhuma placa de vídeo "
                    "dedicada foi incluída na montagem."
                ),
                related_slots=[Slot.CPU, Slot.GPU],
                suggestion=(
                    "Adicione uma placa de vídeo dedicada ou escolha um CPU com vídeo integrado."
                ),
            )
        )

    # 9. Storage M.2 vs Motherboard M.2 slots
    if storage and mb and storage_specs and mb_specs:
        is_m2 = storage_specs.interface in {"nvme_pcie3", "nvme_pcie4"}
        if is_m2 and mb_specs.m2_slots < 1:
            alerts.append(
                Alert(
                    id="compat_storage_no_m2_slot",
                    kind=AlertKind.COMPATIBILITY,
                    severity=AlertSeverity.CRITICAL,
                    title="Placa-mãe não possui slot M.2 para o SSD escolhido",
                    message=(
                        f"O SSD {storage.name} exige slot M.2 NVMe, mas a placa-mãe {mb.name} "
                        "não dispõe de conectores M.2."
                    ),
                    related_slots=[Slot.STORAGE, Slot.MOTHERBOARD],
                    suggestion='Escolha um SSD SATA 2.5" ou uma placa-mãe com slot M.2.',
                )
            )

    return alerts


def is_compatible(build: BuildMap) -> bool:
    """Return True if the build has zero CRITICAL compatibility/power/clearance alerts."""
    return not any(a.severity == AlertSeverity.CRITICAL for a in check_compatibility(build))
