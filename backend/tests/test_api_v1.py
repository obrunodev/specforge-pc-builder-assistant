from collections.abc import AsyncIterator

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.pool import StaticPool
from sqlmodel import SQLModel, create_engine

from app.contract import CONTRACT_VERSION
from app.core.config import Settings
from app.main import create_app


@pytest_asyncio.fixture
async def api_client() -> AsyncIterator[AsyncClient]:
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)
    app = create_app(Settings(llm_provider="mock"), db_engine=engine)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client
    engine.dispose()


@pytest.mark.asyncio
async def test_intake_options_and_interpret_endpoints(api_client: AsyncClient) -> None:
    resp = await api_client.get("/api/v1/intake/options")
    assert resp.status_code == 200
    data = resp.json()
    assert data["contract_version"] == CONTRACT_VERSION
    assert len(data["risk_tiers"]) == 3
    assert len(data["price_bands"]) == 4
    assert len(data["targets"]) >= 45

    interp = await api_client.post(
        "/api/v1/intake/interpret",
        json={"free_text": "Quero gastar 5 mil pra jogar CS2 em 1080p sem dor de cabeça"},
    )
    assert interp.status_code == 200
    interp_data = interp.json()
    assert interp_data["suggested_intake"]["budget_brl"] == 5000
    assert interp_data["suggested_intake"]["risk_tier"] == "zero_headache"
    assert "cs2" in interp_data["matched_targets"]


@pytest.mark.asyncio
async def test_recommendation_session_and_builds_crud_flow(api_client: AsyncClient) -> None:
    rec_resp = await api_client.post(
        "/api/v1/recommendations",
        json={
            "budget_brl": 5200,
            "use_cases": ["gaming"],
            "targets": ["cs2", "cyberpunk_2077"],
            "resolution": "1080p",
            "target_fps": 144,
            "risk_tier": "balanced",
        },
    )
    assert rec_resp.status_code == 200
    rec = rec_resp.json()
    assert len(rec["parts"]) == 8
    assert rec["session_id"]

    # Session history recorded automatically
    sess_resp = await api_client.get(f"/api/v1/sessions/{rec['session_id']}")
    assert sess_resp.status_code == 200
    sess = sess_resp.json()
    assert len(sess["messages"]) == 2

    # Save build
    save_resp = await api_client.post(
        "/api/v1/builds",
        json={"title": "PC 1080p Teste", "recommendation": rec},
    )
    assert save_resp.status_code == 201
    saved = save_resp.json()
    build_id = saved["id"]
    assert saved["title"] == "PC 1080p Teste"

    # List builds
    list_resp = await api_client.get("/api/v1/builds?limit=10&offset=0")
    assert list_resp.status_code == 200
    assert list_resp.json()["total"] == 1

    # Get build
    get_resp = await api_client.get(f"/api/v1/builds/{build_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == build_id

    # Duplicate build
    dup_resp = await api_client.post(f"/api/v1/builds/{build_id}/duplicate")
    assert dup_resp.status_code == 201
    dup_id = dup_resp.json()["id"]
    assert dup_id != build_id

    # Delete build
    del_resp = await api_client.delete(f"/api/v1/builds/{build_id}")
    assert del_resp.status_code == 204
    missing_resp = await api_client.get(f"/api/v1/builds/{build_id}")
    assert missing_resp.status_code == 404
    assert missing_resp.json()["code"] == "not_found"


@pytest.mark.asyncio
async def test_validation_422_and_llm_usage_endpoints(api_client: AsyncClient) -> None:
    bad_resp = await api_client.post(
        "/api/v1/recommendations",
        json={"use_cases": ["gaming"]},  # missing both budget_brl and price_band
    )
    assert bad_resp.status_code == 422
    err = bad_resp.json()
    assert err["code"] == "validation_error"
    assert err["contract_version"] == CONTRACT_VERSION
    assert len(err["details"]) >= 1

    usage_resp = await api_client.get("/api/v1/llm/usage")
    assert usage_resp.status_code == 200
    usage = usage_resp.json()
    assert usage["monthly_budget_usd"] == 2.0
    assert usage["spent_usd"] == 0.0
    assert usage["budget_reached"] is False
