from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient

from app.contract import CONTRACT_VERSION
from app.core.config import Settings
from app.db.engine import create_db_engine
from app.main import create_app


@pytest.mark.asyncio
async def test_health_endpoint_returns_ok_and_versions() -> None:
    app = create_app(Settings())
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "version": "0.1.0",
        "contract_version": CONTRACT_VERSION,
    }


@pytest.mark.asyncio
async def test_cors_allows_configured_localhost_origin() -> None:
    app = create_app(Settings(cors_origins=["http://localhost:3000"]))
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.options(
            "/health",
            headers={
                "Origin": "http://localhost:3000",
                "Access-Control-Request-Method": "GET",
            },
        )

    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"


@pytest.mark.asyncio
async def test_cors_blocks_unlisted_origin() -> None:
    app = create_app(Settings(cors_origins=["http://localhost:3000"]))
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(
            "/health",
            headers={"Origin": "https://unauthorized.example.com"},
        )

    assert response.status_code == 200
    assert "access-control-allow-origin" not in response.headers


def test_sqlite_engine_uses_resolved_local_path(tmp_path: Path) -> None:
    db_file = tmp_path / "var" / "specforge.db"
    db_file.parent.mkdir(parents=True, exist_ok=True)
    engine = create_db_engine(Settings(database_url=f"sqlite:///{db_file}"))
    with engine.connect() as conn:
        assert conn.exec_driver_sql("SELECT 1").scalar() == 1
    engine.dispose()
