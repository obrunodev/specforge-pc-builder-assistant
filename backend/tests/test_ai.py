from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from sqlmodel import Session, SQLModel, create_engine

from app.ai import (
    LlmUsageRepository,
    MockProvider,
    RecommendationNarrative,
    VertexClaudeProvider,
    estimate_call_cost_usd,
)
from app.catalog import get_requirements_catalog
from app.contract import (
    BuildIntake,
    IntakeOptions,
    PriceBand,
    PriceBandRange,
    Resolution,
    RiskTier,
    Slot,
    TargetOption,
    UseCase,
    UseCaseOption,
)
from app.core.config import Settings
from app.engine import generate_candidates, get_risk_tier_options


@pytest.fixture
def mem_session() -> Session:
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        yield session
    engine.dispose()


def _sample_options() -> IntakeOptions:
    req = get_requirements_catalog()
    return IntakeOptions(
        risk_tiers=get_risk_tier_options(),
        price_bands=[
            PriceBandRange(
                id=PriceBand.ENTRY,
                label="Entrada",
                min_brl=2200,
                max_brl=3799,
                description="Entrada",
            ),
            PriceBandRange(
                id=PriceBand.MAINSTREAM,
                label="Intermediário",
                min_brl=3800,
                max_brl=6499,
                description="Intermediário",
            ),
            PriceBandRange(
                id=PriceBand.ADVANCED,
                label="Avançado",
                min_brl=6500,
                max_brl=10499,
                description="Avançado",
            ),
            PriceBandRange(
                id=PriceBand.ENTHUSIAST,
                label="Entusiasta",
                min_brl=10500,
                max_brl=None,
                description="Entusiasta",
            ),
        ],
        use_cases=[UseCaseOption(id=u, label=u.value, description=u.value) for u in UseCase],
        resolutions=list(Resolution),
        targets=[TargetOption(id=i.id, name=i.name, category=i.category) for i in req.all_items()],
    )


def test_mock_provider_interprets_text_and_explains_without_network() -> None:
    provider = MockProvider()
    interp = provider.interpret_intake(
        "Quero gastar 5 mil pra jogar CS2 e Cyberpunk em 1080p 144Hz sem dor de cabeça",
        _sample_options(),
    )
    assert interp.suggested_intake.budget_brl == 5000
    assert interp.suggested_intake.risk_tier == RiskTier.ZERO_HEADACHE
    assert interp.suggested_intake.resolution == Resolution.P1080
    assert interp.suggested_intake.target_fps == 144
    assert {"cs2", "cyberpunk_2077"} <= set(interp.matched_targets)

    cands = generate_candidates(interp.suggested_intake).candidates
    narrative = provider.select_and_explain(interp.suggested_intake, cands)
    assert narrative.selected_candidate_id == cands[0].id
    assert set(narrative.part_reasons.keys()) == set(Slot)
    assert narrative.ai_fallback is False


def test_budget_cap_blocks_vertex_call_and_falls_back(mem_session: Session) -> None:
    settings = Settings(llm_provider="vertex", llm_monthly_budget_usd=2.0)
    repo = LlmUsageRepository(mem_session, settings)
    # Record spend already at $2.00
    repo.record_usage(
        operation="select_and_explain",
        model="claude-haiku-5-5",
        input_tokens=10_000_000,
        output_tokens=2_000_000,
    )
    status = repo.current_month_spend()
    assert status.budget_reached is True

    fake_client = MagicMock()
    provider = VertexClaudeProvider(db_session=mem_session, settings=settings, client=fake_client)

    intake = BuildIntake(budget_brl=5000, use_cases=[UseCase.GAMING])
    cands = generate_candidates(intake).candidates
    narrative = provider.select_and_explain(intake, cands)

    fake_client.messages.parse.assert_not_called()
    assert narrative.ai_fallback is True
    assert narrative.selected_candidate_id == cands[0].id


def test_vertex_records_usage_and_rejects_invalid_candidate_id(mem_session: Session) -> None:
    settings = Settings(llm_provider="vertex", llm_monthly_budget_usd=2.0)
    intake = BuildIntake(budget_brl=5000, use_cases=[UseCase.GAMING])
    cands = generate_candidates(intake).candidates

    bad_narrative = RecommendationNarrative(
        selected_candidate_id="cand-invented-by-llm",
        summary="Resumo gerado com id inventado fora da lista.",
        part_reasons={s: "Motivo válido para o slot." for s in Slot},
        assistant_message="Mensagem do mascote Spark.",
    )
    fake_client = MagicMock()
    fake_client.messages.parse.return_value = SimpleNamespace(
        stop_reason="end_turn",
        parsed_output=bad_narrative,
        usage=SimpleNamespace(
            input_tokens=2000,
            output_tokens=600,
            cache_creation_input_tokens=0,
            cache_read_input_tokens=500,
        ),
    )

    provider = VertexClaudeProvider(db_session=mem_session, settings=settings, client=fake_client)
    result = provider.select_and_explain(intake, cands)

    # Rejected invalid ID and fell back to valid candidate
    assert result.ai_fallback is True
    assert result.selected_candidate_id == cands[0].id

    # Real call was still recorded in llm_usage
    usage = LlmUsageRepository(mem_session, settings).current_month_spend()
    assert usage.total_calls == 1
    assert usage.spent_usd == estimate_call_cost_usd("claude-haiku-5-5", 2000, 600, 0, 500)


@pytest.mark.parametrize("stop_reason", ["refusal", "max_tokens"])
def test_vertex_handles_refusal_and_max_tokens_without_error(
    mem_session: Session, stop_reason: str
) -> None:
    settings = Settings(llm_provider="vertex", llm_monthly_budget_usd=2.0)
    intake = BuildIntake(budget_brl=5000, use_cases=[UseCase.GAMING])
    cands = generate_candidates(intake).candidates

    fake_client = MagicMock()
    fake_client.messages.parse.return_value = SimpleNamespace(
        stop_reason=stop_reason,
        parsed_output=None,
        usage=SimpleNamespace(
            input_tokens=1000,
            output_tokens=1500,
            cache_creation_input_tokens=0,
            cache_read_input_tokens=0,
        ),
    )

    provider = VertexClaudeProvider(db_session=mem_session, settings=settings, client=fake_client)
    result = provider.select_and_explain(intake, cands)
    assert result.ai_fallback is True
    assert result.selected_candidate_id == cands[0].id
