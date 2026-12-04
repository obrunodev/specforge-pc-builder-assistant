"""Deterministic zero-network, zero-cost MockProvider used in dev, tests, and fallback."""

import re
from collections.abc import Collection

from app.ai.provider import RecommendationNarrative
from app.catalog import get_requirements_catalog
from app.contract import (
    BuildIntake,
    BuildPreferences,
    IntakeInterpretation,
    IntakeOptions,
    PriceBand,
    Resolution,
    RiskTier,
    Slot,
    UseCase,
)
from app.engine import CandidateBuild

MAX_FREE_TEXT_CHARS = 1000


def _extract_budget_brl(text: str) -> int | None:
    lower = text.lower()
    # Ignore display resolution tokens like "4k" or "2k" when scanning for budget
    cleaned = re.sub(r"\b[24]k\b", " ", lower)
    # Match patterns like "5 mil", "4,5 mil", "5.5k", "12k"
    k_match = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:mil\b|k\b)", cleaned)
    if k_match:
        val = float(k_match.group(1).replace(",", "."))
        return min(50000, max(1500, int(round(val * 1000))))

    # Match "R$ 4.500", "4500", "10.000"
    brl_match = re.search(r"(?:r\$\s*)?(\d{1,2}\.\d{3}|\d{4,5})\b", cleaned)
    if brl_match:
        digits = int(brl_match.group(1).replace(".", ""))
        if 1500 <= digits <= 50000:
            return digits
    return None


def _extract_use_cases(lower: str, matched_categories: Collection[str]) -> list[UseCase]:
    cases: list[UseCase] = []
    if (
        any(
            kw in lower
            for kw in ("jogar", "jogo", "jogos", "gamer", "gaming", "fps", "competitivo")
        )
        or "game" in matched_categories
    ):
        cases.append(UseCase.GAMING)
    if any(
        kw in lower
        for kw in (
            "editar",
            "edição",
            "edicao",
            "vídeo",
            "video",
            "blender",
            "render",
            "stream",
            "premiere",
            "davinci",
            "photoshop",
            "design",
        )
    ):
        cases.append(UseCase.CONTENT_CREATION)
    if any(
        kw in lower
        for kw in ("programar", "programação", "dev", "docker", "código", "codigo", "compilar")
    ):
        cases.append(UseCase.DEVELOPMENT)
    if any(kw in lower for kw in ("trabalho", "escritório", "escritorio", "planilha", "estudar")):
        cases.append(UseCase.PRODUCTIVITY)
    return cases or [UseCase.GENERAL]


class MockProvider:
    """Deterministic local provider implementing LLMProvider with zero network calls."""

    def __init__(self, *, mark_as_fallback: bool = False) -> None:
        self._mark_as_fallback = mark_as_fallback

    def interpret_intake(self, free_text: str, options: IntakeOptions) -> IntakeInterpretation:
        del options
        trimmed = free_text.strip()[:MAX_FREE_TEXT_CHARS]
        lower = trimmed.lower()

        req_cat = get_requirements_catalog()
        matched_items = req_cat.extract_targets_from_text(trimmed)
        matched_ids = [item.id for item in matched_items]
        matched_categories = {item.category for item in matched_items}

        budget = _extract_budget_brl(trimmed)
        price_band: PriceBand | None = None
        uncertainties: list[str] = []
        if budget is None:
            price_band = PriceBand.MAINSTREAM
            uncertainties.append(
                "Não identifiquei um orçamento exato; sugeri a faixa Intermediário para ajuste."
            )

        use_cases = _extract_use_cases(lower, matched_categories)

        resolution: Resolution | None = None
        if UseCase.GAMING in use_cases:
            if "4k" in lower or "2160" in lower:
                resolution = Resolution.K4
            elif "1440" in lower or "2k" in lower or "quad hd" in lower or "qhd" in lower:
                resolution = Resolution.P1440
            elif "1080" in lower or "full hd" in lower or "fhd" in lower:
                resolution = Resolution.P1080
            else:
                resolution = Resolution.P1080
                uncertainties.append(
                    "Assumi 1080p Full HD por padrão; confirme se seu monitor é 1440p ou 4K."
                )

        target_fps: int | None = None
        fps_match = re.search(r"(\d{2,3})\s*(?:fps|hz)", lower)
        if fps_match:
            parsed_fps = int(fps_match.group(1))
            if 30 <= parsed_fps <= 360:
                target_fps = parsed_fps
        elif UseCase.GAMING in use_cases:
            target_fps = 144 if "competitivo" in lower else 60

        if any(
            kw in lower
            for kw in ("sem dor de cabeça", "dor de cabeca", "garantia nacional", "zero risco")
        ):
            risk_tier = RiskTier.ZERO_HEADACHE
        elif any(
            kw in lower
            for kw in (
                "máximo desempenho",
                "maximo desempenho",
                "xeon",
                "aliexpress",
                "importar",
                "barato possível",
                "barato possivel",
            )
        ):
            risk_tier = RiskTier.MAX_PERFORMANCE
        else:
            risk_tier = RiskTier.BALANCED

        rgb_pref = (
            "no"
            if any(kw in lower for kw in ("sem rgb", "discreto", "sem luz"))
            else ("yes" if "rgb" in lower else "indifferent")
        )
        case_pref = (
            "compact_glass" if any(kw in lower for kw in ("compacto", "pequeno", "matx")) else "any"
        )

        if not matched_ids:
            uncertainties.append(
                "Se quiser, selecione os jogos ou programas específicos no passo seguinte para "
                "avaliarmos a adequação."
            )

        suggested = BuildIntake(
            budget_brl=budget,
            price_band=price_band,
            use_cases=use_cases,
            targets=matched_ids,
            free_text=trimmed,
            resolution=resolution,
            target_fps=target_fps,
            risk_tier=risk_tier,
            preferences=BuildPreferences(
                rgb=rgb_pref,  # type: ignore[arg-type]
                case_size=case_pref,  # type: ignore[arg-type]
                avoid_brands=[],
            ),
        )

        budget_label = (
            f"orçamento em torno de R$ {budget:,}".replace(",", ".")
            if budget is not None
            else "faixa Intermediário sugerida"
        )
        targets_label = (
            f" com foco em {', '.join(item.name for item in matched_items[:3])}"
            if matched_items
            else ""
        )
        summary = (
            f"Entendi um pedido com {budget_label}, perfil {risk_tier.value}{targets_label}. "
            "Revise os campos abaixo e confirme antes de montar."
        )

        return IntakeInterpretation(
            suggested_intake=suggested,
            understood_summary=summary,
            uncertainties=uncertainties,
            matched_targets=matched_ids,
            ai_fallback=self._mark_as_fallback,
        )

    def select_and_explain(
        self, intake: BuildIntake, candidates: list[CandidateBuild]
    ) -> RecommendationNarrative:
        if not candidates:
            raise ValueError("Cannot select narrative from empty candidate list.")

        chosen = candidates[0]
        tier_labels = {
            RiskTier.MAX_PERFORMANCE: "Máximo Desempenho",
            RiskTier.BALANCED: "Equilibrado",
            RiskTier.ZERO_HEADACHE: "Sem Dor de Cabeça",
        }
        band_labels = {
            PriceBand.ENTRY: "Entrada",
            PriceBand.MAINSTREAM: "Intermediário",
            PriceBand.ADVANCED: "Avançado",
            PriceBand.ENTHUSIAST: "Entusiasta",
        }

        cpu_name = chosen.parts[Slot.CPU].name
        gpu_name = chosen.parts[Slot.GPU].name
        tier_pt = tier_labels[chosen.risk_tier]
        band_pt = band_labels[chosen.price_band]

        summary = (
            f"Configuração {chosen.label.lower()} na faixa {band_pt} ({tier_pt}) combinando "
            f"{cpu_name} e {gpu_name}, validada por regras de compatibilidade."
        )
        assistant_message = (
            f"Preparei uma build {band_pt.lower()} no perfil {tier_pt}! "
            "Vamos encaixar cada peça e conferir todos os detalhes juntos."
        )

        slot_messages: dict[Slot, str] = {}
        for slot, part in chosen.parts.items():
            reason = chosen.part_reasons.get(slot, "")
            short_reason = reason[:150].rstrip(".")
            slot_messages[slot] = f"{part.name}: {short_reason}."[:240]

        return RecommendationNarrative(
            selected_candidate_id=chosen.id,
            summary=summary,
            part_reasons=dict(chosen.part_reasons),
            assistant_message=assistant_message,
            slot_messages=slot_messages,
            ai_fallback=self._mark_as_fallback,
        )
