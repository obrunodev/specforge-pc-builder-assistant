"""Deterministic candidate PC configuration generator (zero LLM, pruned search < 200ms)."""

from dataclasses import dataclass, field

from app.catalog import (
    CatalogPart,
    PartsCatalog,
    RequirementsCatalog,
    get_catalog,
    get_requirements_catalog,
)
from app.contract import (
    Alert,
    AlertKind,
    AlertSeverity,
    BuildIntake,
    CaseSpecs,
    CpuCoolerSpecs,
    CpuSpecs,
    GpuSpecs,
    MotherboardSpecs,
    PriceBand,
    PsuSpecs,
    RamSpecs,
    RequirementFit,
    RequirementFitStatus,
    RiskTier,
    Slot,
    StorageSpecs,
    UseCase,
)
from app.engine.bottlenecks import analyze_build_bottlenecks
from app.engine.compatibility import (
    check_compatibility,
    estimate_system_power_w,
    is_compatible,
)
from app.engine.risk_profiles import check_risk, filter_by_risk

BAND_ORDER: tuple[PriceBand, ...] = (
    PriceBand.ENTRY,
    PriceBand.MAINSTREAM,
    PriceBand.ADVANCED,
    PriceBand.ENTHUSIAST,
)


@dataclass(frozen=True)
class CandidateBuild:
    """Validated complete 8-slot candidate configuration with structured rationales."""

    id: str
    label: str
    highlight: str
    price_band: PriceBand
    risk_tier: RiskTier
    parts: dict[Slot, CatalogPart]
    part_reasons: dict[Slot, str]
    alerts: list[Alert]
    requirement_fits: list[RequirementFit]
    bottleneck_summary: str
    score: float


@dataclass(frozen=True)
class CandidateGenerationResult:
    """Result returned by generate_candidates."""

    price_band: PriceBand
    candidates: list[CandidateBuild]
    extra_alerts: list[Alert] = field(default_factory=list)


def resolve_price_band(intake: BuildIntake, catalog: PartsCatalog | None = None) -> PriceBand:
    """Map budget_brl or explicit price_band into a canonical PriceBand."""
    if intake.price_band is not None:
        return intake.price_band
    cat = catalog or get_catalog()
    budget = intake.budget_brl or 5000
    for band_def in cat.price_bands.bands:
        upper = band_def.max_brl
        if budget >= band_def.min_brl and (upper is None or budget <= upper):
            return band_def.id
    if budget < cat.price_bands.bands[0].min_brl:
        return PriceBand.ENTRY
    return PriceBand.ENTHUSIAST


def _band_distance(a: PriceBand, b: PriceBand) -> int:
    return abs(BAND_ORDER.index(a) - BAND_ORDER.index(b))


def _allowed_bands_for_slot(target: PriceBand, allow_adjacent_down: bool = True) -> list[PriceBand]:
    idx = BAND_ORDER.index(target)
    bands = [target]
    if allow_adjacent_down and idx > 0:
        bands.append(BAND_ORDER[idx - 1])
    return bands


def _filter_avoided_brands(
    parts: list[CatalogPart], avoid_brands: list[str]
) -> tuple[list[CatalogPart], bool]:
    if not avoid_brands:
        return parts, False
    avoided = {b.strip().lower() for b in avoid_brands if b.strip()}
    kept = [p for p in parts if p.brand.lower() not in avoided]
    if kept:
        return kept, False
    return parts, True


def _pick_case(
    cases: list[CatalogPart],
    mb: CatalogPart,
    gpu: CatalogPart,
    cooler: CatalogPart,
    target_band: PriceBand,
    pref_size: str,
) -> CatalogPart | None:
    mb_s = mb.specs
    gpu_s = gpu.specs
    cooler_s = cooler.specs
    assert isinstance(mb_s, MotherboardSpecs)
    assert isinstance(gpu_s, GpuSpecs)
    assert isinstance(cooler_s, CpuCoolerSpecs)

    compatible: list[CatalogPart] = []
    for c in cases:
        cs = c.specs
        if not isinstance(cs, CaseSpecs):
            continue
        if mb_s.form_factor not in cs.form_factors:
            continue
        if gpu_s.length_mm > cs.max_gpu_length_mm:
            continue
        if (
            cooler_s.cooler_type == "air"
            and cooler_s.height_mm is not None
            and cooler_s.height_mm > cs.max_cooler_height_mm
        ):
            continue
        if (
            cooler_s.cooler_type == "liquid"
            and cooler_s.radiator_mm is not None
            and cooler_s.radiator_mm not in cs.supported_radiators_mm
        ):
            continue
        compatible.append(c)

    if not compatible:
        return None

    compatible.sort(
        key=lambda c: (
            0 if (pref_size != "any" and c.visual_style.variant == pref_size) else 1,
            _band_distance(c.price_band, target_band),
            -c.specs.max_gpu_length_mm if isinstance(c.specs, CaseSpecs) else 0,
        )
    )
    return compatible[0]


def _pick_psu(
    psus: list[CatalogPart],
    cpu: CatalogPart,
    gpu: CatalogPart,
    target_band: PriceBand,
    prefer_headroom: bool,
) -> CatalogPart | None:
    est_w = estimate_system_power_w({Slot.CPU: cpu, Slot.GPU: gpu})
    min_w = int(est_w * 1.30)
    gpu_s = gpu.specs
    assert isinstance(gpu_s, GpuSpecs)
    needed_8pin = sum(1 for c in gpu_s.power_connectors if c == "8pin")
    needs_12vhpwr = "12vhpwr" in gpu_s.power_connectors

    valid: list[CatalogPart] = []
    for p in psus:
        ps = p.specs
        if not isinstance(ps, PsuSpecs):
            continue
        if ps.wattage_w < min_w:
            continue
        if ps.pcie_8pin_count < needed_8pin:
            continue
        if needs_12vhpwr and not ps.has_12vhpwr and ps.pcie_8pin_count < 2:
            continue
        valid.append(p)

    if not valid:
        # Relax to critical margin (1.15x) before giving up
        for p in psus:
            ps = p.specs
            if isinstance(ps, PsuSpecs) and ps.wattage_w >= int(est_w * 1.15):
                valid.append(p)
    if not valid:
        return None

    valid.sort(
        key=lambda p: (
            0 if (needs_12vhpwr and isinstance(p.specs, PsuSpecs) and p.specs.has_12vhpwr) else 1,
            _band_distance(p.price_band, target_band),
            -(p.specs.wattage_w if isinstance(p.specs, PsuSpecs) else 0)
            if prefer_headroom
            else (p.specs.wattage_w if isinstance(p.specs, PsuSpecs) else 0),
        )
    )
    return valid[0]


def _pick_cooler(
    coolers: list[CatalogPart],
    cpu: CatalogPart,
    target_band: PriceBand,
    prefer_liquid: bool,
) -> CatalogPart | None:
    cpu_s = cpu.specs
    assert isinstance(cpu_s, CpuSpecs)
    valid = [
        c
        for c in coolers
        if isinstance(c.specs, CpuCoolerSpecs)
        and cpu_s.socket in c.specs.supported_sockets
        and c.specs.max_tdp_w >= int(cpu_s.tdp_w * 1.2)
    ]
    if not valid:
        valid = [
            c
            for c in coolers
            if isinstance(c.specs, CpuCoolerSpecs)
            and cpu_s.socket in c.specs.supported_sockets
            and c.specs.max_tdp_w >= cpu_s.tdp_w
        ]
    if not valid:
        return None

    valid.sort(
        key=lambda c: (
            0
            if (
                prefer_liquid
                and isinstance(c.specs, CpuCoolerSpecs)
                and c.specs.cooler_type == "liquid"
            )
            else 1,
            _band_distance(c.price_band, target_band),
            -(c.specs.max_tdp_w if isinstance(c.specs, CpuCoolerSpecs) else 0),
        )
    )
    return valid[0]


def _pick_ram(
    rams: list[CatalogPart],
    mb: CatalogPart,
    cpu: CatalogPart,
    target_band: PriceBand,
    prefer_high_cap: bool,
    prefer_rgb: bool,
) -> CatalogPart | None:
    mb_s = mb.specs
    cpu_s = cpu.specs
    assert isinstance(mb_s, MotherboardSpecs)
    assert isinstance(cpu_s, CpuSpecs)
    requires_ecc = mb_s.ecc_registered_only or cpu_s.requires_ecc_registered

    valid = [
        r
        for r in rams
        if isinstance(r.specs, RamSpecs)
        and r.specs.ram_type == mb_s.ram_type
        and r.specs.sticks <= mb_s.ram_slots
        and r.specs.capacity_gb <= mb_s.max_ram_gb
        and r.specs.ecc_registered == requires_ecc
    ]
    if not valid:
        return None

    valid.sort(
        key=lambda r: (
            _band_distance(r.price_band, target_band),
            -(r.specs.capacity_gb if isinstance(r.specs, RamSpecs) else 0)
            if prefer_high_cap
            else 0,
            0 if (prefer_rgb and r.visual_style.rgb.enabled) else 1,
            -(r.specs.speed_mhz if isinstance(r.specs, RamSpecs) else 0),
        )
    )
    return valid[0]


def _pick_storage(
    storages: list[CatalogPart],
    mb: CatalogPart,
    target_band: PriceBand,
    prefer_large: bool,
) -> CatalogPart | None:
    mb_s = mb.specs
    assert isinstance(mb_s, MotherboardSpecs)
    valid = [
        s
        for s in storages
        if isinstance(s.specs, StorageSpecs) and (s.specs.interface == "sata" or mb_s.m2_slots >= 1)
    ]
    if not valid:
        return None

    valid.sort(
        key=lambda s: (
            _band_distance(s.price_band, target_band),
            0 if (isinstance(s.specs, StorageSpecs) and s.specs.interface != "sata") else 1,
            -(s.specs.capacity_gb if isinstance(s.specs, StorageSpecs) else 0)
            if prefer_large
            else 0,
            -(s.specs.tbw if isinstance(s.specs, StorageSpecs) else 0),
        )
    )
    return valid[0]


def _build_part_reasons(
    parts: dict[Slot, CatalogPart], intake: BuildIntake, strategy_label: str
) -> dict[Slot, str]:
    cpu = parts[Slot.CPU]
    mb = parts[Slot.MOTHERBOARD]
    gpu = parts[Slot.GPU]
    ram = parts[Slot.RAM]
    ssd = parts[Slot.STORAGE]
    psu = parts[Slot.PSU]
    cooler = parts[Slot.CPU_COOLER]
    case = parts[Slot.CASE]

    assert isinstance(cpu.specs, CpuSpecs)
    assert isinstance(mb.specs, MotherboardSpecs)
    assert isinstance(gpu.specs, GpuSpecs)
    assert isinstance(ram.specs, RamSpecs)
    assert isinstance(ssd.specs, StorageSpecs)
    assert isinstance(psu.specs, PsuSpecs)
    assert isinstance(cooler.specs, CpuCoolerSpecs)
    assert isinstance(case.specs, CaseSpecs)

    return {
        Slot.CASE: (
            f"Acomoda placa-mãe {mb.specs.form_factor.upper()} e GPU de até "
            f"{case.specs.max_gpu_length_mm} mm com bom fluxo de ar ({strategy_label})."
        ),
        Slot.MOTHERBOARD: (
            f"Soquete {mb.specs.socket} ({mb.specs.chipset}) compatível com {cpu.name}, "
            f"suporte a {mb.specs.ram_type} e {mb.specs.m2_slots} slot(s) M.2."
        ),
        Slot.CPU: (
            f"{cpu.specs.cores} núcleos / {cpu.specs.threads} threads ({cpu.specs.tdp_w} W) "
            f"dimensionados para {', '.join(u.value for u in intake.use_cases)}."
        ),
        Slot.CPU_COOLER: (
            f"Dissipação de até {cooler.specs.max_tdp_w} W compatível com {cpu.specs.socket}, "
            f"mantendo o {cpu.name} com boa margem térmica."
        ),
        Slot.RAM: (
            f"{ram.specs.capacity_gb} GB ({ram.specs.sticks}x) {ram.specs.ram_type} "
            f"{ram.specs.speed_mhz} MHz em dual-channel para fluidez no uso escolhido."
        ),
        Slot.STORAGE: (
            f"SSD de {ssd.specs.capacity_gb} GB ({ssd.specs.interface.upper()}) para sistema "
            "responsivo e carregamentos rápidos."
        ),
        Slot.GPU: (
            f"{gpu.specs.vram_gb} GB de VRAM para a faixa {gpu.price_band.value}, equilibrada com "
            f"o {cpu.name} na estratégia {strategy_label}."
        ),
        Slot.PSU: (
            f"{psu.specs.wattage_w} W ({psu.specs.efficiency}, Tier {psu.specs.quality_tier}) "
            f"com folga acima do consumo estimado (~{estimate_system_power_w(parts)} W)."
        ),
    }


def _score_candidate(
    parts: dict[Slot, CatalogPart],
    intake: BuildIntake,
    target_band: PriceBand,
    alerts: list[Alert],
    fits: list[RequirementFit],
    strategy: str,
) -> float:
    score = 100.0
    for alert in alerts:
        if alert.severity == AlertSeverity.CRITICAL:
            score -= 100.0
        elif alert.severity == AlertSeverity.WARNING:
            score -= 6.0 if alert.kind != AlertKind.RISK else 2.5

    fit_bonus = {
        RequirementFitStatus.EXCEEDS: 12.0,
        RequirementFitStatus.MEETS_RECOMMENDED: 8.0,
        RequirementFitStatus.MEETS_MINIMUM: 2.0,
        RequirementFitStatus.BELOW_MINIMUM: -14.0,
    }
    for fit in fits:
        score += fit_bonus[fit.status]

    cpu_s = parts[Slot.CPU].specs
    gpu_s = parts[Slot.GPU].specs
    ram_s = parts[Slot.RAM].specs
    mb_s = parts[Slot.MOTHERBOARD].specs
    assert isinstance(cpu_s, CpuSpecs)
    assert isinstance(gpu_s, GpuSpecs)
    assert isinstance(ram_s, RamSpecs)
    assert isinstance(mb_s, MotherboardSpecs)

    is_gaming = UseCase.GAMING in intake.use_cases
    is_work = bool({UseCase.CONTENT_CREATION, UseCase.DEVELOPMENT} & set(intake.use_cases))

    if is_gaming:
        score += gpu_s.performance_score * 0.25 + cpu_s.single_core_score * 0.14
    if is_work:
        score += (
            cpu_s.multi_core_score * 0.22
            + ram_s.capacity_gb * 0.35
            + gpu_s.performance_score * 0.10
        )
    if not is_gaming and not is_work:
        score += cpu_s.single_core_score * 0.15 + cpu_s.multi_core_score * 0.15

    if strategy == "gpu_focus":
        score += gpu_s.performance_score * 0.12
    elif strategy == "upgrade_headroom":
        if mb_s.socket == "AM5":
            score += 8.0
        if mb_s.ram_type == "DDR5":
            score += 4.0

    # Reward staying closely aligned with target price band
    band_penalty = sum(_band_distance(p.price_band, target_band) * 3.0 for p in parts.values())
    score -= band_penalty

    if intake.preferences.rgb == "yes":
        score += sum(1.5 for p in parts.values() if p.visual_style.rgb.enabled)
    elif intake.preferences.rgb == "no":
        score += sum(1.5 for p in parts.values() if not p.visual_style.rgb.enabled)

    return round(score, 2)


def generate_candidates(
    intake: BuildIntake,
    catalog: PartsCatalog | None = None,
    requirements_catalog: RequirementsCatalog | None = None,
    max_candidates: int = 3,
) -> CandidateGenerationResult:
    """Generate 1 to 3 valid, compatible candidate builds strictly from the curated catalog."""
    cat = catalog or get_catalog()
    req_cat = requirements_catalog or get_requirements_catalog()
    target_band = resolve_price_band(intake, cat)
    extra_alerts: list[Alert] = []

    pool: dict[Slot, list[CatalogPart]] = {}
    relaxed_brands = False
    for slot in Slot:
        by_risk = filter_by_risk(cat.for_slot(slot), intake.risk_tier)
        filtered, was_relaxed = _filter_avoided_brands(by_risk, intake.preferences.avoid_brands)
        if was_relaxed:
            relaxed_brands = True
        pool[slot] = filtered

    if relaxed_brands:
        extra_alerts.append(
            Alert(
                id="gen_relaxed_avoid_brands",
                kind=AlertKind.REQUIREMENT,
                severity=AlertSeverity.INFO,
                title="Preferência de marcas a evitar foi flexibilizada em parte dos slots",
                message=(
                    "Alguns slots não tinham opção compatível fora das marcas evitadas dentro "
                    "desta faixa e perfil; priorizamos manter a build 100% compatível."
                ),
                related_slots=[],
                suggestion="Amplie a faixa de orçamento ou reduza restrições de marca.",
            )
        )

    is_work = bool({UseCase.CONTENT_CREATION, UseCase.DEVELOPMENT} & set(intake.use_cases))
    prefer_rgb = intake.preferences.rgb == "yes"
    allowed_bands = set(_allowed_bands_for_slot(target_band))

    def band_scoped(slot: Slot) -> list[CatalogPart]:
        scoped = [p for p in pool[slot] if p.price_band in allowed_bands]
        return scoped or pool[slot]

    cpus = band_scoped(Slot.CPU)
    mbs = band_scoped(Slot.MOTHERBOARD)
    gpus = band_scoped(Slot.GPU)

    strategies = [
        (
            "balanced",
            "Equilibrada",
            "Melhor equilíbrio geral entre processador, placa de vídeo e faixa de investimento.",
        ),
        (
            "gpu_focus",
            "Foco em GPU",
            "Prioriza maior força gráfica e VRAM dentro da faixa para jogos e renderização.",
        ),
        (
            "upgrade_headroom",
            "Folga para upgrade",
            "Prioriza plataforma moderna (AM5/DDR5 quando disponível), fonte e gabinete amplos.",
        ),
    ]

    found: list[CandidateBuild] = []
    seen_signatures: set[tuple[str, str, str]] = set()

    for strat_key, strat_label, strat_highlight in strategies:
        best_for_strat: CandidateBuild | None = None

        # Pruned top CPUs & GPUs for this strategy (keeps runtime < 15 ms)
        ranked_cpus = sorted(
            cpus,
            key=lambda c: (
                0 if c.price_band == target_band else 1,
                0
                if (
                    strat_key == "upgrade_headroom"
                    and isinstance(c.specs, CpuSpecs)
                    and c.specs.socket == "AM5"
                )
                else 1,
                -(
                    (c.specs.multi_core_score if is_work else c.specs.single_core_score)
                    if isinstance(c.specs, CpuSpecs)
                    else 0
                ),
            ),
        )[:4]

        ranked_gpus = sorted(
            gpus,
            key=lambda g: (
                0 if g.price_band == target_band else 1,
                -(g.specs.performance_score if isinstance(g.specs, GpuSpecs) else 0),
            ),
        )[:4]

        for cpu in ranked_cpus:
            cpu_s = cpu.specs
            if not isinstance(cpu_s, CpuSpecs):
                continue
            compat_mbs = [
                m
                for m in mbs
                if isinstance(m.specs, MotherboardSpecs)
                and m.specs.socket == cpu_s.socket
                and cpu_s.generation in m.specs.supported_cpu_generations
            ]
            if not compat_mbs:
                compat_mbs = [
                    m
                    for m in pool[Slot.MOTHERBOARD]
                    if isinstance(m.specs, MotherboardSpecs)
                    and m.specs.socket == cpu_s.socket
                    and cpu_s.generation in m.specs.supported_cpu_generations
                ]
            if not compat_mbs:
                continue

            compat_mbs.sort(key=lambda m: _band_distance(m.price_band, target_band))
            mb = compat_mbs[0]

            ram = _pick_ram(
                pool[Slot.RAM],
                mb,
                cpu,
                target_band,
                prefer_high_cap=is_work,
                prefer_rgb=prefer_rgb,
            )
            storage = _pick_storage(pool[Slot.STORAGE], mb, target_band, prefer_large=is_work)
            cooler = _pick_cooler(
                pool[Slot.CPU_COOLER],
                cpu,
                target_band,
                prefer_liquid=(target_band in {PriceBand.ADVANCED, PriceBand.ENTHUSIAST}),
            )
            if not (ram and storage and cooler):
                continue

            for gpu in ranked_gpus:
                sig = (cpu.id, gpu.id, mb.id)
                if sig in seen_signatures:
                    continue

                psu = _pick_psu(
                    pool[Slot.PSU],
                    cpu,
                    gpu,
                    target_band,
                    prefer_headroom=(strat_key == "upgrade_headroom"),
                )
                case = _pick_case(
                    pool[Slot.CASE],
                    mb,
                    gpu,
                    cooler,
                    target_band,
                    intake.preferences.case_size,
                )
                if not (psu and case):
                    continue

                build_parts: dict[Slot, CatalogPart] = {
                    Slot.CASE: case,
                    Slot.MOTHERBOARD: mb,
                    Slot.CPU: cpu,
                    Slot.CPU_COOLER: cooler,
                    Slot.RAM: ram,
                    Slot.STORAGE: storage,
                    Slot.GPU: gpu,
                    Slot.PSU: psu,
                }

                if not is_compatible(build_parts):
                    continue
                risk_alerts = check_risk(build_parts, intake.risk_tier)
                if any(a.severity == AlertSeverity.CRITICAL for a in risk_alerts):
                    continue

                compat_alerts = check_compatibility(build_parts)
                analysis = analyze_build_bottlenecks(build_parts, intake, req_cat)
                all_alerts = [*compat_alerts, *risk_alerts, *analysis.alerts, *extra_alerts]
                score = _score_candidate(
                    build_parts,
                    intake,
                    target_band,
                    all_alerts,
                    analysis.requirement_fits,
                    strat_key,
                )

                cand = CandidateBuild(
                    id=f"cand-{strat_key}",
                    label=strat_label,
                    highlight=strat_highlight,
                    price_band=target_band,
                    risk_tier=intake.risk_tier,
                    parts=build_parts,
                    part_reasons=_build_part_reasons(build_parts, intake, strat_label),
                    alerts=all_alerts,
                    requirement_fits=analysis.requirement_fits,
                    bottleneck_summary=analysis.bottleneck_summary,
                    score=score,
                )
                if best_for_strat is None or cand.score > best_for_strat.score:
                    best_for_strat = cand

        if best_for_strat is not None:
            sig = (
                best_for_strat.parts[Slot.CPU].id,
                best_for_strat.parts[Slot.GPU].id,
                best_for_strat.parts[Slot.MOTHERBOARD].id,
            )
            seen_signatures.add(sig)
            found.append(best_for_strat)

    found.sort(key=lambda c: c.score, reverse=True)
    return CandidateGenerationResult(
        price_band=target_band,
        candidates=found[:max_candidates],
        extra_alerts=extra_alerts,
    )
