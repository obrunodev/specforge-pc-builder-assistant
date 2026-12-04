"""Risk profile rules governing allowed brands, stores, warranty, and risk disclosure alerts."""

from collections.abc import Mapping, Sequence
from datetime import date
from functools import lru_cache
from pathlib import Path

import yaml

from app.catalog import DEFAULT_DATA_DIR, CatalogPart
from app.contract import (
    Alert,
    AlertKind,
    AlertSeverity,
    BrandTier,
    MotherboardSpecs,
    PsuSpecs,
    RiskTier,
    RiskTierOption,
    Slot,
    Store,
    StrictModel,
)


class RiskProfileRule(StrictModel):
    """Single risk profile policy definition loaded from risk_profiles.yaml."""

    label: str
    description: str
    pros: list[str]
    cons: list[str]
    allowed_stores: list[Store]
    allowed_brand_tiers: list[BrandTier]
    critical_slots: list[Slot]
    critical_slot_brand_tiers: list[BrandTier]
    min_psu_quality_tiers: list[str]
    require_national_warranty: bool


class RiskProfilesConfig(StrictModel):
    """Root YAML schema for backend/data/risk_profiles.yaml."""

    last_reviewed: date
    profiles: dict[RiskTier, RiskProfileRule]


@lru_cache(maxsize=1)
def get_risk_profiles(data_dir: Path = DEFAULT_DATA_DIR) -> RiskProfilesConfig:
    """Load and cache risk profile policies from YAML."""
    path = data_dir / "risk_profiles.yaml"
    raw = yaml.safe_load(path.read_text(encoding="utf-8"))
    return RiskProfilesConfig.model_validate(raw)


def get_risk_tier_options() -> list[RiskTierOption]:
    """Return contract RiskTierOption items for GET /api/v1/intake/options."""
    cfg = get_risk_profiles()
    ordered = (RiskTier.MAX_PERFORMANCE, RiskTier.BALANCED, RiskTier.ZERO_HEADACHE)
    return [
        RiskTierOption(
            id=tier,
            label=cfg.profiles[tier].label,
            description=cfg.profiles[tier].description,
            pros=list(cfg.profiles[tier].pros),
            cons=list(cfg.profiles[tier].cons),
            allowed_stores=list(cfg.profiles[tier].allowed_stores),
        )
        for tier in ordered
    ]


def allowed_stores_for_tier(tier: RiskTier) -> list[Store]:
    """Return ordered list of stores permitted by the given risk tier."""
    return list(get_risk_profiles().profiles[tier].allowed_stores)


def is_part_allowed_for_risk(part: CatalogPart, tier: RiskTier) -> bool:
    """Return True if a curated catalog part complies with the risk tier policy."""
    rule = get_risk_profiles().profiles[tier]
    if tier not in part.risk_tiers:
        return False
    if part.brand_tier not in rule.allowed_brand_tiers:
        return False
    if part.slot in rule.critical_slots and part.brand_tier not in rule.critical_slot_brand_tiers:
        return False
    if rule.require_national_warranty and not part.national_warranty:
        return False
    if not any(store in rule.allowed_stores for store in part.sold_at):
        return False
    return not (
        isinstance(part.specs, PsuSpecs)
        and part.specs.quality_tier not in rule.min_psu_quality_tiers
    )


def filter_by_risk(parts: Sequence[CatalogPart], tier: RiskTier) -> list[CatalogPart]:
    """Filter catalog parts keeping only those permitted by the selected risk tier."""
    return [part for part in parts if is_part_allowed_for_risk(part, tier)]


def check_risk(build: Mapping[Slot, CatalogPart], tier: RiskTier) -> list[Alert]:
    """Emit risk policy violation alerts and transparent risk disclosure warnings."""
    rule = get_risk_profiles().profiles[tier]
    alerts: list[Alert] = []

    imported_slots: list[Slot] = []
    white_label_slots: list[Slot] = []
    has_xeon_x99 = False

    for slot, part in build.items():
        if not is_part_allowed_for_risk(part, tier):
            alerts.append(
                Alert(
                    id=f"risk_violation_{slot.value}",
                    kind=AlertKind.RISK,
                    severity=AlertSeverity.CRITICAL,
                    title=f"{part.name} não atende ao perfil {rule.label}",
                    message=(
                        f"A peça {part.name} ({part.brand_tier.value}, garantia nacional="
                        f"{'sim' if part.national_warranty else 'não'}) viola as regras do "
                        f"perfil {rule.label}."
                    ),
                    related_slots=[slot],
                    suggestion=(
                        f"Troque por uma peça de marca consolidada compatível com {rule.label} "
                        "ou ajuste o perfil de risco."
                    ),
                )
            )
            continue

        if not part.national_warranty:
            imported_slots.append(slot)
        if part.brand_tier == BrandTier.WHITE_LABEL:
            white_label_slots.append(slot)
        if isinstance(part.specs, MotherboardSpecs) and part.specs.chipset.upper() == "X99":
            has_xeon_x99 = True
        if isinstance(part.specs, PsuSpecs) and part.specs.quality_tier in {"C", "D"}:
            alerts.append(
                Alert(
                    id="risk_psu_tier_c",
                    kind=AlertKind.RISK,
                    severity=AlertSeverity.WARNING,
                    title="Fonte de entrada (Tier C): atenção à longevidade",
                    message=(
                        f"A fonte {part.name} é aceita no perfil {rule.label} para manter o custo "
                        "baixo, mas usa componentes internos mais simples que modelos Tier B/A."
                    ),
                    related_slots=[Slot.PSU],
                    suggestion="Se puder investir um pouco mais, prefira uma fonte Tier B ou A.",
                )
            )

    if has_xeon_x99:
        alerts.append(
            Alert(
                id="risk_xeon_x99_platform",
                kind=AlertKind.RISK,
                severity=AlertSeverity.WARNING,
                title="Kit Xeon/X99: atenção à garantia, importação e BIOS",
                message=(
                    "A plataforma Xeon/X99 entrega excelente custo-benefício em núcleos, porém usa "
                    "peças importadas sem garantia nacional, BIOS simplificada e sujeitas a taxas."
                ),
                related_slots=[Slot.MOTHERBOARD, Slot.CPU, Slot.RAM],
                suggestion=(
                    "Se preferir garantia nacional e facilidade de upgrade, mude para o perfil "
                    "Equilibrado."
                ),
            )
        )
    elif imported_slots:
        alerts.append(
            Alert(
                id="risk_imported_warranty",
                kind=AlertKind.RISK,
                severity=AlertSeverity.WARNING,
                title="Peças sem garantia nacional (importação)",
                message=(
                    "Parte desta configuração depende de compra internacional, sujeita a prazo "
                    "maior, tributação e garantia limitada fora do Brasil."
                ),
                related_slots=imported_slots,
                suggestion="Para RMA nacional em todas as peças, use o perfil Sem Dor de Cabeça.",
            )
        )

    if white_label_slots and not has_xeon_x99:
        alerts.append(
            Alert(
                id="risk_white_label_parts",
                kind=AlertKind.RISK,
                severity=AlertSeverity.WARNING,
                title="Componentes de marca white-label incluídos",
                message=(
                    "Alguns componentes priorizam o menor custo possível com marcas white-label, "
                    "podendo ter controle de qualidade ou garantia menos padronizados."
                ),
                related_slots=white_label_slots,
                suggestion=(
                    "Nos perfis Equilibrado e Sem Dor de Cabeça priorizamos marcas consolidadas."
                ),
            )
        )

    return alerts
