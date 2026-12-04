"""Heuristic bottleneck analysis and game/software requirement fit evaluation."""

from dataclasses import dataclass

from app.catalog import RequirementsCatalog, TargetRequirement, get_requirements_catalog
from app.contract import (
    Alert,
    AlertKind,
    AlertSeverity,
    BuildIntake,
    CpuSpecs,
    GpuSpecs,
    MotherboardSpecs,
    PriceBand,
    RamSpecs,
    RequirementFit,
    RequirementFitStatus,
    Resolution,
    Slot,
    StorageSpecs,
    UseCase,
)
from app.engine.compatibility import BuildMap

BAND_RANK: dict[PriceBand, int] = {
    PriceBand.ENTRY: 0,
    PriceBand.MAINSTREAM: 1,
    PriceBand.ADVANCED: 2,
    PriceBand.ENTHUSIAST: 3,
}


@dataclass(frozen=True)
class BottleneckAnalysis:
    """Result of bottleneck and requirement fit analysis."""

    bottleneck_summary: str
    alerts: list[Alert]
    requirement_fits: list[RequirementFit]


def evaluate_target_fit(
    build: BuildMap,
    target: TargetRequirement,
    resolution: Resolution | None,
    target_fps: int | None,
) -> RequirementFit:
    """Evaluate qualitative build adequacy against a single game or software target."""
    cpu = build.get(Slot.CPU)
    gpu = build.get(Slot.GPU)
    ram = build.get(Slot.RAM)
    storage = build.get(Slot.STORAGE)

    cpu_specs = cpu.specs if cpu and isinstance(cpu.specs, CpuSpecs) else None
    gpu_specs = gpu.specs if gpu and isinstance(gpu.specs, GpuSpecs) else None
    ram_specs = ram.specs if ram and isinstance(ram.specs, RamSpecs) else None
    storage_specs = storage.specs if storage and isinstance(storage.specs, StorageSpecs) else None

    cpu_s = cpu_specs.single_core_score if cpu_specs else 0
    cpu_m = cpu_specs.multi_core_score if cpu_specs else 0
    gpu_s = gpu_specs.performance_score if gpu_specs else 0
    vram_gb = gpu_specs.vram_gb if gpu_specs else 0
    ram_gb = ram_specs.capacity_gb if ram_specs else 0
    storage_gb = storage_specs.capacity_gb if storage_specs else 0

    eff_res = resolution or Resolution.P1080
    gpu_mult = (
        target.resolution_gpu_multipliers.get(eff_res, 1.0) if target.category == "game" else 1.0
    )
    fps_cpu_mult = (
        1.05
        if (
            target.category == "game"
            and target.workload_profile == "cpu_bound"
            and (target_fps or 60) >= 120
        )
        else 1.0
    )

    min_req = target.minimum
    rec_req = target.recommended

    min_gpu = int(min_req.gpu * gpu_mult)
    rec_gpu = int(rec_req.gpu * gpu_mult)
    rec_cpu_s = int(rec_req.cpu_single * fps_cpu_mult)

    below_reasons: list[str] = []
    if cpu_s < min_req.cpu_single or cpu_m < min_req.cpu_multi:
        below_reasons.append("processador abaixo do mínimo")
    if min_gpu > 0 and gpu_s < min_gpu:
        below_reasons.append(f"placa de vídeo abaixo do mínimo para {eff_res.value}")
    if ram_gb < min_req.ram_gb:
        below_reasons.append(f"RAM abaixo de {min_req.ram_gb} GB")
    if min_req.vram_gb > 0 and vram_gb < min_req.vram_gb:
        below_reasons.append(f"VRAM abaixo de {min_req.vram_gb} GB")

    res_label = f" em {eff_res.value}" if target.category == "game" else ""

    if below_reasons:
        return RequirementFit(
            target_id=target.id,
            target_name=target.name,
            status=RequirementFitStatus.BELOW_MINIMUM,
            notes=(
                f"Estimativa abaixo do mínimo{res_label}: {', '.join(below_reasons)}. "
                "Pode exigir ajustes gráficos severos ou revisão da faixa."
            ),
        )

    rec_gaps: list[str] = []
    if cpu_s < int(rec_cpu_s * 0.95) or cpu_m < int(rec_req.cpu_multi * 0.95):
        rec_gaps.append("CPU")
    if rec_gpu > 0 and gpu_s < int(rec_gpu * 0.95):
        rec_gaps.append("GPU")
    if ram_gb < rec_req.ram_gb:
        rec_gaps.append(f"RAM ({rec_req.ram_gb} GB recomendados)")
    if rec_req.vram_gb > 0 and vram_gb < rec_req.vram_gb:
        rec_gaps.append(f"VRAM ({rec_req.vram_gb} GB recomendados)")

    if rec_gaps:
        return RequirementFit(
            target_id=target.id,
            target_name=target.name,
            status=RequirementFitStatus.MEETS_MINIMUM,
            notes=(
                f"Atende ao mínimo{res_label}, ficando abaixo do recomendado em "
                f"{', '.join(rec_gaps)} (estimativa heurística)."
            ),
        )

    cpu_ratio = min(cpu_s / max(rec_cpu_s, 1), cpu_m / max(rec_req.cpu_multi, 1))
    gpu_ratio = gpu_s / max(rec_gpu, 1) if rec_gpu > 0 else cpu_ratio
    avg_headroom = (cpu_ratio + gpu_ratio) / 2.0
    has_storage = storage_gb >= rec_req.storage_gb

    if avg_headroom >= 1.15 and has_storage:
        return RequirementFit(
            target_id=target.id,
            target_name=target.name,
            status=RequirementFitStatus.EXCEEDS,
            notes=(
                f"Estimativa acima do recomendado{res_label}, com boa folga de desempenho "
                "para qualidade alta."
            ),
        )

    return RequirementFit(
        target_id=target.id,
        target_name=target.name,
        status=RequirementFitStatus.MEETS_RECOMMENDED,
        notes=(
            f"Atende ao nível recomendado{res_label} segundo nossa escala relativa "
            "(estimativa qualitativa)."
        ),
    )


def analyze_build_bottlenecks(
    build: BuildMap,
    intake: BuildIntake,
    requirements_catalog: RequirementsCatalog | None = None,
) -> BottleneckAnalysis:
    """Analyze CPU/GPU balance, memory, VRAM, storage, budget balance, and target fits."""
    req_catalog = requirements_catalog or get_requirements_catalog()
    alerts: list[Alert] = []

    cpu = build.get(Slot.CPU)
    gpu = build.get(Slot.GPU)
    ram = build.get(Slot.RAM)
    storage = build.get(Slot.STORAGE)
    mb = build.get(Slot.MOTHERBOARD)

    cpu_specs = cpu.specs if cpu and isinstance(cpu.specs, CpuSpecs) else None
    gpu_specs = gpu.specs if gpu and isinstance(gpu.specs, GpuSpecs) else None
    ram_specs = ram.specs if ram and isinstance(ram.specs, RamSpecs) else None
    storage_specs = storage.specs if storage and isinstance(storage.specs, StorageSpecs) else None
    mb_specs = mb.specs if mb and isinstance(mb.specs, MotherboardSpecs) else None

    is_gaming = UseCase.GAMING in intake.use_cases
    is_heavy_work = bool({UseCase.CONTENT_CREATION, UseCase.DEVELOPMENT} & set(intake.use_cases))
    resolution = intake.resolution or (Resolution.P1080 if is_gaming else None)
    high_fps = (intake.target_fps or 60) >= 120

    # 1. CPU <-> GPU balance
    summary_parts: list[str] = []
    if cpu and gpu and cpu_specs and gpu_specs:
        gpu_score = gpu_specs.performance_score
        cpu_single = cpu_specs.single_core_score

        if is_gaming and resolution == Resolution.P1080:
            ratio = gpu_score / max(cpu_single, 1)
            threshold = 1.32 if high_fps else 1.45
            if ratio > threshold:
                alerts.append(
                    Alert(
                        id="bottleneck_cpu_1080p",
                        kind=AlertKind.BOTTLENECK,
                        severity=AlertSeverity.WARNING,
                        title="Possível gargalo de processador em 1080p",
                        message=(
                            f"Em 1080p{' competitivo' if high_fps else ''}, o processador "
                            f"{cpu.name} pode limitar parte do potencial da {gpu.name} "
                            "(estimativa heurística)."
                        ),
                        related_slots=[Slot.CPU, Slot.GPU],
                        suggestion=(
                            "Considere subir um degrau de processador ou jogar em 1440p para "
                            "transferir mais carga à placa de vídeo."
                        ),
                    )
                )
                summary_parts.append(
                    f"A {gpu.name} tem sobra frente ao {cpu.name} em 1080p, indicando possível "
                    "limitação de CPU em cenas competitivas (estimativa)."
                )
            elif cpu_single / max(gpu_score, 1) > 1.45:
                alerts.append(
                    Alert(
                        id="bottleneck_gpu_1080p",
                        kind=AlertKind.BOTTLENECK,
                        severity=AlertSeverity.INFO,
                        title="Processador com grande folga em relação à GPU",
                        message=(
                            f"O {cpu.name} sobra bastante em relação à {gpu.name}, deixando "
                            "espaço excelente para um upgrade futuro de placa de vídeo."
                        ),
                        related_slots=[Slot.GPU, Slot.CPU],
                        suggestion=(
                            "Se o foco principal for gráficos pesados, redirecionar parte do "
                            "orçamento para a GPU trará mais ganho visual."
                        ),
                    )
                )
                summary_parts.append(
                    f"O {cpu.name} tem folga em relação à {gpu.name}, o que facilita upgrades "
                    "futuros de GPU."
                )
            else:
                summary_parts.append(
                    f"Conjunto estimado como bem equilibrado para 1080p entre {cpu.name} e "
                    f"{gpu.name}."
                )
        elif is_gaming and resolution == Resolution.K4 and gpu_score < 140:
            alerts.append(
                Alert(
                    id="bottleneck_gpu_4k",
                    kind=AlertKind.BOTTLENECK,
                    severity=AlertSeverity.WARNING,
                    title="Placa de vídeo limitada para jogos em 4K",
                    message=(
                        f"A resolução 4K exige muita largura de banda gráfica; a {gpu.name} tende "
                        "a ser o principal fator limitante em títulos modernos (estimativa)."
                    ),
                    related_slots=[Slot.GPU],
                    suggestion=(
                        "Use upscaling (DLSS/FSR), reduza para 1440p ou suba para a faixa "
                        "Entusiasta."
                    ),
                )
            )
            summary_parts.append(
                f"Em 4K, a carga concentra-se na {gpu.name}, que pode exigir upscaling em jogos "
                "pesados."
            )
        elif is_gaming and resolution == Resolution.P1440 and gpu_score < 100:
            alerts.append(
                Alert(
                    id="bottleneck_gpu_1440p",
                    kind=AlertKind.BOTTLENECK,
                    severity=AlertSeverity.WARNING,
                    title="GPU justa para 1440p em títulos exigentes",
                    message=(
                        f"A {gpu.name} é voltada principalmente a 1080p; em 1440p pode exigir "
                        "redução de qualidade gráfica (estimativa)."
                    ),
                    related_slots=[Slot.GPU],
                    suggestion="Para 1440p com folga, prefira uma GPU com 12 GB+ de VRAM.",
                )
            )
            summary_parts.append(
                f"Em 1440p, a {gpu.name} fica no limite em jogos pesados; ajustes gráficos podem "
                "ser necessários."
            )
        else:
            res_text = f" em {resolution.value}" if resolution else ""
            summary_parts.append(
                f"Equilíbrio estimado satisfatório{res_text} entre {cpu.name} e {gpu.name}."
            )

    # 2. RAM capacity & dual-channel
    if ram and ram_specs:
        if ram_specs.sticks < 2:
            alerts.append(
                Alert(
                    id="bottleneck_ram_single_channel",
                    kind=AlertKind.BOTTLENECK,
                    severity=AlertSeverity.WARNING,
                    title="Memória em single-channel reduz desempenho",
                    message=(
                        "Usar apenas 1 módulo de RAM reduz a largura de banda e pode causar "
                        "quedas de estabilidade em jogos e tarefas pesadas."
                    ),
                    related_slots=[Slot.RAM],
                    suggestion="Prefira sempre um kit com 2 módulos (dual-channel).",
                )
            )
        if is_heavy_work and ram_specs.capacity_gb < 32:
            alerts.append(
                Alert(
                    id="bottleneck_ram_workstation",
                    kind=AlertKind.BOTTLENECK,
                    severity=AlertSeverity.WARNING,
                    title="16 GB podem ficar justos para criação ou desenvolvimento",
                    message=(
                        f"O kit {ram.name} ({ram_specs.capacity_gb} GB) atende ao básico, mas "
                        "edição de vídeo, Blender ou Docker se beneficiam muito de 32 GB."
                    ),
                    related_slots=[Slot.RAM],
                    suggestion="Se o orçamento permitir, suba para 32 GB (2x16 GB).",
                )
            )

    # 3. VRAM vs resolution
    if (
        gpu
        and gpu_specs
        and is_gaming
        and resolution in {Resolution.P1440, Resolution.K4}
        and gpu_specs.vram_gb < 12
    ):
        alerts.append(
            Alert(
                id="bottleneck_vram_high_res",
                kind=AlertKind.BOTTLENECK,
                severity=AlertSeverity.WARNING,
                title=f"VRAM justa ({gpu_specs.vram_gb} GB) para {resolution.value}",
                message=(
                    f"Jogos modernos em {resolution.value} com texturas altas frequentemente "
                    f"ultrapassam {gpu_specs.vram_gb} GB de VRAM."
                ),
                related_slots=[Slot.GPU],
                suggestion="Considere uma GPU de 12 GB ou 16 GB de VRAM ou ajuste texturas.",
            )
        )

    # 4. Storage capacity vs use case
    if storage and storage_specs and is_heavy_work and storage_specs.capacity_gb < 1000:
        alerts.append(
            Alert(
                id="bottleneck_storage_capacity",
                kind=AlertKind.REQUIREMENT,
                severity=AlertSeverity.INFO,
                title="Espaço em SSD pode encher rápido para criação/dev",
                message=(
                    f"Um SSD de {storage_specs.capacity_gb} GB atende ao sistema, mas projetos de "
                    "vídeo, containers e jogos grandes ocupam espaço rapidamente."
                ),
                related_slots=[Slot.STORAGE],
                suggestion="Considere 1 TB ou 2 TB NVMe quando possível.",
            )
        )

    # 5. Budget allocation imbalance (e.g., enthusiast MB + entry GPU for gaming)
    if (
        is_gaming
        and mb
        and gpu
        and mb_specs
        and gpu_specs
        and BAND_RANK[mb.price_band] - BAND_RANK[gpu.price_band] >= 2
    ):
        alerts.append(
            Alert(
                id="bottleneck_budget_imbalance",
                kind=AlertKind.BOTTLENECK,
                severity=AlertSeverity.WARNING,
                title="Desequilíbrio de investimento entre placa-mãe e GPU",
                message=(
                    f"A placa-mãe ({mb.price_band.value}) está duas faixas acima da placa de "
                    f"vídeo ({gpu.price_band.value}) em um PC focado em jogos."
                ),
                related_slots=[Slot.MOTHERBOARD, Slot.GPU],
                suggestion=(
                    "Optar por uma placa-mãe mais equilibrada libera orçamento para uma GPU "
                    "mais forte."
                ),
            )
        )

    # 6. Requirement fits for requested games/software
    fits: list[RequirementFit] = []
    for target_id in intake.targets:
        target = req_catalog.get(target_id) or req_catalog.match_target(target_id)
        if target is None:
            continue
        fit = evaluate_target_fit(build, target, resolution, intake.target_fps)
        fits.append(fit)
        if fit.status == RequirementFitStatus.BELOW_MINIMUM:
            alerts.append(
                Alert(
                    id=f"req_below_min_{target.id}",
                    kind=AlertKind.REQUIREMENT,
                    severity=AlertSeverity.WARNING,
                    title=f"{target.name}: abaixo do requisito mínimo estimado",
                    message=fit.notes,
                    related_slots=[Slot.GPU, Slot.CPU, Slot.RAM],
                    suggestion=(
                        "Aumente a faixa de orçamento, reduza a resolução alvo ou ajuste o "
                        "perfil de risco."
                    ),
                )
            )

    bottleneck_summary = (
        " ".join(summary_parts)
        if summary_parts
        else "Estimativa heurística de equilíbrio concluída na escala relativa do SpecForge."
    )

    return BottleneckAnalysis(
        bottleneck_summary=bottleneck_summary,
        alerts=alerts,
        requirement_fits=fits,
    )
