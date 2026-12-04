"""End-to-end PC recommendation orchestration service."""

import logging

from app.ai.mock_provider import MockProvider
from app.ai.provider import LLMProvider, RecommendationNarrative
from app.catalog import (
    PartsCatalog,
    RequirementsCatalog,
    get_catalog,
    get_requirements_catalog,
)
from app.contract import (
    CANONICAL_ASSEMBLY_ORDER,
    CONTRACT_VERSION,
    Alert,
    AlertKind,
    AlertSeverity,
    AlternativeSummary,
    AssistantPayload,
    BuildIntake,
    BuildPart,
    BuildRecommendation,
    IntakeOptions,
    MascotCue,
    MascotState,
    PriceBandRange,
    Resolution,
    Slot,
    TargetOption,
    UseCase,
    UseCaseOption,
)
from app.engine import (
    CandidateBuild,
    build_search_links,
    generate_candidates,
    get_risk_tier_options,
)

logger = logging.getLogger(__name__)

SEVERITY_ORDER: dict[AlertSeverity, int] = {
    AlertSeverity.CRITICAL: 0,
    AlertSeverity.WARNING: 1,
    AlertSeverity.INFO: 2,
}

USE_CASE_OPTIONS: tuple[UseCaseOption, ...] = (
    UseCaseOption(
        id=UseCase.GAMING,
        label="Jogos",
        description="Jogos competitivos ou AAA em 1080p, 1440p ou 4K.",
    ),
    UseCaseOption(
        id=UseCase.PRODUCTIVITY,
        label="Produtividade",
        description="Multitarefa, escritório, planilhas e navegação intensa.",
    ),
    UseCaseOption(
        id=UseCase.CONTENT_CREATION,
        label="Criação de conteúdo",
        description="Edição de vídeo, design gráfico, modelagem 3D e streaming.",
    ),
    UseCaseOption(
        id=UseCase.DEVELOPMENT,
        label="Desenvolvimento",
        description="IDEs, Docker, compilação e experimentos com IA local.",
    ),
    UseCaseOption(
        id=UseCase.GENERAL,
        label="Uso geral",
        description="Estudos, entretenimento e uso cotidiano ágil.",
    ),
)


def build_intake_options(
    catalog: PartsCatalog | None = None,
    requirements_catalog: RequirementsCatalog | None = None,
) -> IntakeOptions:
    """Build IntakeOptions payload from curated catalogs and risk profiles."""
    cat = catalog or get_catalog()
    req = requirements_catalog or get_requirements_catalog()
    return IntakeOptions(
        contract_version=CONTRACT_VERSION,
        risk_tiers=get_risk_tier_options(),
        price_bands=[
            PriceBandRange(
                id=b.id,
                label=b.label,
                min_brl=b.min_brl,
                max_brl=b.max_brl,
                description=b.description,
            )
            for b in cat.price_bands.bands
        ],
        use_cases=list(USE_CASE_OPTIONS),
        resolutions=list(Resolution),
        targets=[
            TargetOption(id=item.id, name=item.name, category=item.category)
            for item in req.all_items()
        ],
    )


def _dedupe_and_sort_alerts(alerts: list[Alert]) -> list[Alert]:
    by_id: dict[str, Alert] = {}
    for alert in alerts:
        existing = by_id.get(alert.id)
        if existing is None or SEVERITY_ORDER[alert.severity] < SEVERITY_ORDER[existing.severity]:
            by_id[alert.id] = alert
    return sorted(by_id.values(), key=lambda a: (SEVERITY_ORDER[a.severity], a.id))


def _build_mascot_cues(
    chosen: CandidateBuild,
    narrative: RecommendationNarrative,
    alerts: list[Alert],
) -> AssistantPayload:
    slot_warning: dict[Slot, Alert] = {}
    for alert in alerts:
        is_warn = alert.severity in {AlertSeverity.WARNING, AlertSeverity.CRITICAL}
        if not (is_warn or alert.kind == AlertKind.RISK):
            continue
        for slot in alert.related_slots:
            if slot not in slot_warning:
                slot_warning[slot] = alert

    cues: list[MascotCue] = []
    for slot in CANONICAL_ASSEMBLY_ORDER:
        part = chosen.parts[slot]
        if slot in slot_warning:
            alert = slot_warning[slot]
            msg = f"Atenção em {part.name}: {alert.title}."[:280]
            cues.append(MascotCue(at_slot=slot, state=MascotState.WARNING_RISK, message=msg))
        else:
            raw_msg = narrative.slot_messages.get(slot) or f"Encaixando {part.name} no gabinete."
            cues.append(
                MascotCue(at_slot=slot, state=MascotState.PRESENTING_PART, message=raw_msg[:280])
            )

    has_risk_or_warn = bool(slot_warning)
    cues.append(
        MascotCue(
            at_slot=None,
            state=MascotState.COMPLETED,
            message=(
                "Montagem concluída! Revise os avisos destacados e clique em qualquer peça para "
                "ver os links de compra."
                if has_risk_or_warn
                else "Máquina pronta e validada! Clique em qualquer peça para explorar detalhes "
                "e links nas lojas."
            ),
        )
    )

    initial_state = MascotState.WARNING_RISK if has_risk_or_warn else MascotState.PRESENTING_PART
    return AssistantPayload(
        mascot_state=initial_state,
        message=narrative.assistant_message[:400],
        cues=cues,
    )


class RecommendationService:
    """Orchestrates candidate generation, LLM narrative, store links, and mascot cues."""

    def __init__(
        self,
        provider: LLMProvider | None = None,
        catalog: PartsCatalog | None = None,
        requirements_catalog: RequirementsCatalog | None = None,
    ) -> None:
        self._provider: LLMProvider = provider or MockProvider()
        self._catalog = catalog or get_catalog()
        self._requirements = requirements_catalog or get_requirements_catalog()
        self._fallback_provider = MockProvider(mark_as_fallback=True)

    def recommend(
        self, intake: BuildIntake, *, session_id: str | None = None
    ) -> BuildRecommendation:
        """Transform a BuildIntake into a complete validated BuildRecommendation."""
        normalized_intake = intake
        ai_fallback = False

        # Step 1: Enrich free-text targets if user sent free_text without explicit targets
        if intake.free_text and not intake.targets:
            try:
                options = build_intake_options(self._catalog, self._requirements)
                interp = self._provider.interpret_intake(intake.free_text, options)
                if interp.matched_targets:
                    normalized_intake = intake.model_copy(
                        update={"targets": list(interp.matched_targets)}
                    )
                if interp.ai_fallback:
                    ai_fallback = True
            except Exception as exc:
                logger.warning("Free-text enrichment failed (%s); continuing.", type(exc).__name__)
                ai_fallback = True

        # Step 2: Deterministic candidate generation (100% compatible, risk-checked)
        gen_result = generate_candidates(
            normalized_intake,
            catalog=self._catalog,
            requirements_catalog=self._requirements,
        )
        candidates = gen_result.candidates
        if not candidates:
            raise RuntimeError("No valid candidate configuration could be generated.")

        # Step 3: Controlled LLM selection & narrative with graceful fallback
        try:
            narrative = self._provider.select_and_explain(normalized_intake, candidates)
        except Exception as exc:
            logger.warning(
                "LLM select_and_explain raised %s; degrading to MockProvider fallback.",
                type(exc).__name__,
            )
            narrative = self._fallback_provider.select_and_explain(normalized_intake, candidates)

        if narrative.ai_fallback:
            ai_fallback = True

        chosen = next(
            (c for c in candidates if c.id == narrative.selected_candidate_id),
            candidates[0],
        )

        # Step 4: Assemble canonical 8-slot BuildPart list with deterministic search links
        build_parts: list[BuildPart] = []
        for idx, slot in enumerate(CANONICAL_ASSEMBLY_ORDER, start=1):
            cat_part = chosen.parts[slot]
            reason = (
                narrative.part_reasons.get(slot)
                or chosen.part_reasons.get(slot)
                or f"{cat_part.name} selecionado para a faixa {chosen.price_band.value}."
            )
            build_parts.append(
                BuildPart(
                    part=cat_part.to_contract_part(),
                    reason=reason,
                    search_links=build_search_links(cat_part, chosen.risk_tier),
                    assembly_order=idx,
                )
            )

        # Step 5: Deduplicated, severity-sorted alerts + alternative summaries + mascot cues
        alerts = _dedupe_and_sort_alerts(chosen.alerts)
        alternatives = [
            AlternativeSummary(
                id=alt.id,
                label=alt.label,
                risk_tier=alt.risk_tier,
                price_band=alt.price_band,
                highlight=alt.highlight,
                key_parts={
                    Slot.CPU: alt.parts[Slot.CPU].name,
                    Slot.GPU: alt.parts[Slot.GPU].name,
                    Slot.MOTHERBOARD: alt.parts[Slot.MOTHERBOARD].name,
                },
            )
            for alt in candidates
            if alt.id != chosen.id
        ]
        assistant = _build_mascot_cues(chosen, narrative, alerts)

        return BuildRecommendation(
            contract_version=CONTRACT_VERSION,
            session_id=session_id,
            intake=normalized_intake,
            risk_tier=chosen.risk_tier,
            price_band=chosen.price_band,
            parts=build_parts,
            alerts=alerts,
            requirement_fits=chosen.requirement_fits,
            bottleneck_summary=chosen.bottleneck_summary,
            summary=narrative.summary,
            alternatives=alternatives,
            assistant=assistant,
            ai_fallback=ai_fallback,
        )
