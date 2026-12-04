import json
from pathlib import Path

import pytest
from alembic.config import Config
from sqlalchemy import inspect
from sqlmodel import Session, SQLModel, create_engine

from alembic import command
from app.contract import BuildIntake, BuildRecommendation, MascotState, Slot, UseCase
from app.db.models import BuildRecord
from app.db.repositories import BuildRepository, SessionRepository, is_legacy_contract_version

REPO_ROOT = Path(__file__).resolve().parents[2]
BACKEND_ROOT = REPO_ROOT / "backend"
FIXTURES_DIR = REPO_ROOT / "contract" / "fixtures"


@pytest.fixture
def mem_session() -> Session:
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        yield session
    engine.dispose()


def _load_fixture_recommendation(name: str = "build_balanced.json") -> BuildRecommendation:
    raw = json.loads((FIXTURES_DIR / name).read_text(encoding="utf-8"))
    return BuildRecommendation.model_validate(raw)


def test_alembic_upgrade_head_creates_all_tables(tmp_path: Path) -> None:
    db_file = tmp_path / "alembic_test.db"
    alembic_cfg = Config(str(BACKEND_ROOT / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(BACKEND_ROOT / "alembic"))
    alembic_cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_file}")

    command.upgrade(alembic_cfg, "head")

    engine = create_engine(f"sqlite:///{db_file}")
    tables = set(inspect(engine).get_table_names())
    engine.dispose()

    assert {"build", "build_part", "session", "session_message", "alembic_version"} <= tables


def test_build_repository_roundtrip_list_duplicate_delete(mem_session: Session) -> None:
    repo = BuildRepository(mem_session)
    rec = _load_fixture_recommendation("build_balanced.json")

    saved = repo.create(rec, title="Meu PC 1080p")
    assert saved.title == "Meu PC 1080p"
    assert saved.is_legacy_contract is False
    assert saved.recommendation.model_dump(exclude={"build_id"}) == rec.model_dump(
        exclude={"build_id"}
    )

    fetched = repo.get(saved.id)
    assert fetched is not None
    assert fetched.id == saved.id
    assert len(fetched.recommendation.parts) == len(Slot)

    dup = repo.duplicate(saved.id)
    assert dup is not None
    assert dup.id != saved.id
    assert "(cópia)" in dup.title

    listing = repo.list(limit=10, offset=0)
    assert listing.total == 2
    assert len(listing.items) == 2
    assert listing.items[0].key_parts[Slot.CPU] == "AMD Ryzen 5 5600"

    assert repo.delete(saved.id) is True
    assert repo.get(saved.id) is None
    assert repo.delete("non-existent-id") is False


def test_legacy_contract_version_detection(mem_session: Session) -> None:
    repo = BuildRepository(mem_session)
    saved = repo.create(_load_fixture_recommendation(), title="Build Antiga")

    record = mem_session.get(BuildRecord, saved.id)
    assert record is not None
    record.contract_version = "0.9.0"
    mem_session.add(record)
    mem_session.commit()

    fetched = repo.get(saved.id)
    assert fetched is not None
    assert fetched.is_legacy_contract is True
    assert is_legacy_contract_version("0.9.0") is True
    assert is_legacy_contract_version("1.0.0") is False


def test_session_repository_lifecycle(mem_session: Session) -> None:
    repo = SessionRepository(mem_session)
    intake = BuildIntake(budget_brl=5000, use_cases=[UseCase.GAMING])

    created = repo.create(intake=intake)
    assert created.intake == intake
    assert created.messages == []

    repo.add_message(created.id, role="user", content="Quero jogar CS2")
    repo.add_message(
        created.id,
        role="assistant",
        content="Montando recomendação equilibrada!",
        mascot_state=MascotState.PRESENTING_PART,
    )

    history = repo.get(created.id)
    assert history is not None
    assert len(history.messages) == 2
    assert history.messages[0].role == "user"
    assert history.messages[1].mascot_state == MascotState.PRESENTING_PART
